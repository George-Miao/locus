"""Package references, ports, and the antenna exclusion region."""

from pathlib import Path

from build123d import Align, Cylinder, Pos, Rot, import_step
from shapes import block


def _add_front_tht_reliefs(m, front):
    p = m.parameters
    tail_top = (
        p.pcb_top + p.front_tht_tail_max + p.front_tht_process_margin
    )
    relief_top = p.pcb_top + p.front_tht_clearance
    for ref, board_x, board_y, width, length in p.front_tht_fields:
        x, y = p.pcb_to_model(board_x, board_y)
        x0, x1 = x - width / 2, x + width / 2
        y0, y1 = y - length / 2, y + length / 2
        tail = block(x0, x1, y0, y1, p.pcb_top, tail_top)
        relief = block(x0, x1, y0, y1, p.pcb_top, relief_top)
        roof = block(x0, x1, y0, y1, relief_top, p.body_top)
        front = front - relief
        m.probes[f"{ref} top tail envelope"] = tail
        m.probes[f"front {ref} relief"] = relief
        m.probes[f"front {ref} residual roof"] = roof
    return front


def add_electronics(m, rear, front, pcb):
    p = m.parameters
    front = _add_front_tht_reliefs(m, front)
    ground_half_width = (p.pcb_width - 0.8) / 2
    m.probes["GNSS ground region"] = block(
        -ground_half_width,
        ground_half_width,
        p.ground_south,
        p.ground_north,
        p.pcb_bottom,
        p.pcb_top,
    )
    m.probes["GNSS component exclusion"] = block(
        -ground_half_width,
        ground_half_width,
        p.ground_south,
        p.ground_north,
        p.wall,
        p.pcb_bottom,
    )

    # ST LPS25HB DocID027112 Rev 4, Figure 22 and Table 24, p46:
    # 2.6 mm maximum body width and 0.8 mm maximum body height.
    sensor_x, sensor_y = p.pcb_to_model(-27.215, -35.576235)
    m.add(
        "LPS25HB",
        block(
            sensor_x - 1.3,
            sensor_x + 1.3,
            sensor_y - 1.3,
            sensor_y + 1.3,
            p.pcb_bottom - 0.8,
            p.pcb_bottom,
        ),
        "#8a969a",
    )

    # The PCB places U6 at board-local (0, 40), below the PCB.
    _, gnss_y = p.pcb_to_model(0, 40)
    gnss = block(
        -10.6,
        10.6,
        gnss_y - 10.1,
        gnss_y + 10.1,
        p.pcb_bottom - 4.4,
        p.pcb_bottom,
    )
    gnss = gnss + block(
        -10,
        10,
        gnss_y - 10,
        gnss_y + 10,
        p.pcb_bottom - p.gnss_height,
        p.pcb_bottom - 4.4,
    )
    m.add("DAN-F10N", gnss, "#bea86b")

    usb_y = p.usb_center_y
    usb_face_x = p.usb_shell_face_x
    usb_half_face = p.usb_face_width / 2
    usb = block(
        usb_face_x - p.usb_body_depth,
        usb_face_x,
        usb_y - usb_half_face,
        usb_y + usb_half_face,
        p.pcb_bottom - p.usb_body_height,
        p.pcb_bottom,
    )
    usb = usb - block(
        usb_face_x - 5.9,
        usb_face_x + 0.1,
        usb_y - 3.9,
        usb_y + 3.9,
        p.pcb_bottom - 2.7,
        p.pcb_bottom - 0.45,
    )
    usb = usb + block(
        usb_face_x - 5.6,
        usb_face_x - 0.2,
        usb_y - 2.8,
        usb_y + 2.8,
        p.pcb_bottom - 1.9,
        p.pcb_bottom - 1.3,
    )
    # Four shell tabs solder below the PCB; two plastic pegs use the
    # source footprint's 0.65 mm unplated holes.
    for tab_x in (26.53, 30.46):
        for side in (-1, 1):
            usb = usb + block(
                tab_x - 0.8,
                tab_x + 0.8,
                usb_y + side * 5.11 - 0.69,
                usb_y + side * 5.11 + 0.69,
                p.pcb_bottom - 0.2,
                p.pcb_bottom,
            )
    m.probes["USB shell underside"] = usb
    locator_bores = []
    for side in (-1, 1):
        peg_x, peg_y = 27.03, usb_y + side * 2.89
        bore = Pos(peg_x, peg_y, p.pcb_bottom - 0.1) * Cylinder(
            0.325,
            p.pcb_thickness + 0.2,
            align=(Align.CENTER, Align.CENTER, Align.MIN),
        )
        locator_bores.append(bore)
        pcb = pcb - bore
        usb = usb + Pos(peg_x, peg_y, p.pcb_bottom - 0.1) * Cylinder(
            0.275,
            p.usb_peg_length_max + 0.1,
            align=(Align.CENTER, Align.CENTER, Align.MIN),
        )
    m.probes["USB locator bores"] = locator_bores[0] + locator_bores[1]
    m.add("USB-C reference", usb, "#a9b1b7")
    usb_relief = block(
        usb_face_x - p.usb_body_depth - 0.3,
        p.usb_outer_x + 0.1,
        usb_y - p.usb_tab_width_max / 2 - 0.2,
        usb_y + p.usb_tab_width_max / 2 + 0.2,
        p.pcb_bottom
        - p.usb_body_height
        - p.usb_height_tolerance
        - p.usb_relief_clearance,
        p.pcb_bottom + 0.3,
    )
    m.probes["rear USB-C relief"] = usb_relief
    rear = rear - usb_relief

    sd_y0, sd_y1 = -36, -22
    sd_outer_x = p.case_side_x((sd_y0 + sd_y1) / 2) - 0.4
    sd = block(
        21.4,
        p.pcb_width / 2,
        sd_y0,
        sd_y1,
        p.pcb_bottom - 2.2,
        p.pcb_bottom,
    )
    sd = sd - block(
        sd_outer_x - 16.2,
        p.pcb_width / 2 + 1,
        -34.8,
        -23.2,
        p.pcb_bottom - 1.75,
        p.pcb_bottom - 0.45,
    )
    m.add("microSD socket reference", sd, "#a9b1b7")
    m.add(
        "microSD card",
        block(
            sd_outer_x - 16,
            sd_outer_x,
            -34.5,
            -23.5,
            p.pcb_bottom - 1.6,
            p.pcb_bottom - 0.6,
        ),
        "#30363b",
    )
    rear = rear - block(
        p.pcb_width / 2 - 0.8,
        p.case_side_x((sd_y0 + sd_y1) / 2) + 0.1,
        sd_y0 - 0.6,
        sd_y1 + 0.6,
        p.pcb_bottom - 2.5,
        p.pcb_bottom + 0.3,
    )

    switch_y = p.button_center_y
    switch_z = p.pcb_bottom - p.switch_height / 2
    switch_half_width = p.switch_face_width / 2
    switch = block(
        p.switch_x_min,
        p.switch_x_max,
        switch_y - switch_half_width,
        switch_y + switch_half_width,
        p.pcb_bottom - p.switch_height,
        p.pcb_bottom,
    )
    m.add("side switch reference", switch, "#454c52")

    case_x = -p.case_side_x(switch_y)
    inner_x = case_x + p.wall
    tab_free_y = switch_y + 1
    tab_anchor_y = tab_free_y - p.button_flex_length
    tab_top = p.seam
    tab_bottom = tab_top - p.button_flex_height
    bottom_slot = block(
        case_x - 0.2,
        inner_x + 0.2,
        tab_anchor_y,
        tab_free_y + p.button_slot / 2,
        tab_bottom - p.button_slot / 2,
        tab_bottom + p.button_slot / 2,
    )
    end_slot = block(
        case_x - 0.2,
        inner_x + 0.2,
        tab_free_y - p.button_slot / 2,
        tab_free_y + p.button_slot / 2,
        tab_bottom - p.button_slot / 2,
        tab_top + 0.1,
    )
    rear = rear - bottom_slot - end_slot

    actuator_end = p.switch_x_min - p.button_switch_gap
    actuator = block(
        inner_x - 0.1,
        actuator_end,
        switch_y - 0.6,
        switch_y + 0.6,
        switch_z - 0.9,
        switch_z + 0.9,
    )
    rear = rear + actuator
    tab_zone = block(
        case_x - 0.1,
        actuator_end,
        tab_anchor_y,
        tab_free_y,
        tab_bottom,
        tab_top,
    )
    m.probes["rear compliant button"] = rear & tab_zone
    m.probes["compliant button relief"] = bottom_slot + end_slot
    m.probes["button actuator"] = actuator
    m.probes["button pressed actuator"] = Pos(p.button_travel, 0, 0) * actuator
    pcb = pcb - block(
        p.switch_x_min - 3.7,
        p.switch_x_min - 1.5,
        switch_y - switch_half_width,
        switch_y + switch_half_width,
        p.pcb_bottom - 0.1,
        p.pcb_top + 0.1,
    )

    # Raytac Rev L section 2.5: 15.5 x 10.5 x 2.25 mm maximum envelope.
    # The PCB puts its physical body at board-local (22, 3).
    module_x, module_y = p.pcb_to_model(22, 3)
    m.add(
        "MCU module",
        block(
            module_x - 7.75,
            module_x + 7.75,
            module_y - 5.25,
            module_y + 5.25,
            p.pcb_bottom - 2.25,
            p.pcb_bottom,
        ),
        "#39464e",
    )
    assets = Path(__file__).resolve().parents[2] / "pcb" / "imports"
    shape = import_step(assets / "nPM1300_QEAA_R7" / "nPM1300_QEAA_R7.step")
    shape = Pos(12, -18, p.pcb_bottom) * Rot(180, 0, 0) * shape
    m.add("PMIC reference", shape, "#39464e")
    return rear, front, pcb

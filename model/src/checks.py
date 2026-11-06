"""Native solid, clearance, support, and cable invariants."""

from itertools import combinations

from report import make_report
from shapes import block


def overlaps(a, b, tolerance=1e-5):
    aa, bb = a.bounding_box(), b.bounding_box()
    return all(
        min(getattr(aa.max, axis), getattr(bb.max, axis))
        - max(getattr(aa.min, axis), getattr(bb.min, axis))
        > tolerance
        for axis in "XYZ"
    )


def volume(shape):
    return 0.0 if shape is None else abs(shape.volume)


def face_width_at_z(shape, z, tolerance=1e-6):
    widths = []
    for face in shape.faces():
        box = face.bounding_box()
        if abs(box.min.Z - z) <= tolerance and abs(box.max.Z - z) <= tolerance:
            widths.append(box.size.X)
    return max(widths, default=0.0)


def validate(m):
    p = m.parameters
    failures = []
    if p.battery_cycled < 7.9 or p.battery_clearance < 0.2:
        failures.append(
            "The selected pouch needs its7.9mm cycled envelope and0.2mm clearance"
        )
    if abs(p.flex_length - 10.15) > 1e-6 or abs(p.flex_radius - 1.4) > 1e-6:
        failures.append("Preserve the selected panel tail length and bend radius")
    base_panel = (
        (p.panel_width, 53.0),
        (p.panel_length, 92.99),
        (p.display_thickness, 1.0),
        (p.display_thickness_max, 1.1),
    )
    if any(abs(actual - expected) > 1e-6 for actual, expected in base_panel):
        failures.append(
            "The mechanical display is not the selected GDEY037T03 base panel"
        )
    # GCT USB4110 Rev B4 is surface-mounted, not an edge clamp. Keep the
    # 1.60 mm nominal board; inspect 1.44-1.76 mm finished boards separately.
    if abs(p.pcb_thickness - 1.60) > 1e-6:
        failures.append("The USB-C proxy needs the nominal 1.60 mm PCB datum")
    if (
        abs(p.usb_face_width - 8.94) > 1e-6
        or abs(p.usb_tab_width_max - 11.6) > 1e-6
        or abs(p.usb_body_depth - 7.7) > 1e-6
        or abs(p.usb_body_height - 3.26) > 1e-6
        or abs(p.usb_peg_length_max - 1.57) > 1e-6
    ):
        failures.append("The USB-C reference differs from the GCT shell and pegs")
    if p.usb_relief_clearance < 0.2 - 1e-6:
        failures.append("The USB-C rear relief lacks vertical assembly margin")
    expected_front_tht_fields = (
        ("J6", 25.0, 16.75, 6.08, 2.27),
        ("J7", 0.0, 79.0, 24.56, 1.7),
        ("J2", -27.0, 14.7, 2.4, 5.4),
        ("TH1", -23.5, 13.8, 1.6, 3.6),
    )
    if p.front_tht_fields != expected_front_tht_fields:
        failures.append("The front-relieved through-hole fields moved from the PCB")
    if (
        abs(p.front_tht_tail_max - 1.4) > 1e-6
        or abs(p.front_tht_process_margin - 0.2) > 1e-6
    ):
        failures.append("The controlled through-hole tail or solder margin changed")
    tail_envelope_height = p.front_tht_tail_max + p.front_tht_process_margin
    if p.front_tht_clearance < 1.8 - 1e-6:
        failures.append("The front through-hole relief is below 1.8mm")
    if p.front_tht_clearance < tail_envelope_height - 1e-6:
        failures.append(
            "The front through-hole relief does not contain the tail envelope"
        )
    roof_residual = p.body_top - p.pcb_top - p.front_tht_clearance
    if roof_residual < p.front_tht_min_roof - 1e-6:
        failures.append("The front through-hole relief leaves too little exterior roof")
    if p.gnss_height < 12.4 or p.wall < 1.2:
        failures.append(
            "The receiver envelope or printable wall was reduced below its design limit"
        )
    if p.battery_pocket_wall < 1.2:
        failures.append("The rear battery pocket wall is below the print limit")
    if not 0 < p.case_chamfer <= p.wall:
        failures.append("The exterior case chamfer exceeds the printable wall")
    if p.width > 72:
        failures.append("The enclosure was not reduced to the compact width")
    if abs(p.width - (p.pcb_width + 2 * p.wall)) > 1e-6:
        failures.append("The case width is not the PCB width plus two side walls")
    if abs(p.corner - (p.pcb_corner_radius + p.wall)) > 1e-6:
        failures.append("The case corner does not follow the compact PCB corner")
    if p.corner > p.screen_active_side_clearance + 1e-6:
        failures.append(
            "The case corner radius exceeds the active-screen side clearance"
        )
    if abs(p.length - (p.pcb_length + 2 * p.wall)) > 1e-6:
        failures.append("The case length is not the PCB length plus two end walls")
    if abs(p.pcb_width - (p.battery_reserve_width + 4)) > 1e-6:
        failures.append("The PCB width is not close to the battery reserve")
    if p.battery_pocket_clearance < 0.5:
        failures.append("The rear battery pocket lacks print-fit margin")
    if p.mount_hole_radius > 1.2:
        failures.append("The rear screw clearance holes are oversized")
    if abs(p.panel_bottom - p.pcb_top) > 1e-6:
        failures.append("The display is not laid directly on the PCB")
    pcb_north = m.get("PCB").bounding_box().max.Y
    if abs(pcb_north - p.panel_north - p.screen_to_pcb_north) > 1e-6:
        failures.append("The PCB north edge moved from its selected display offset")
    case_box = (m.get("front") + m.get("rear")).bounding_box()
    pcb_box = m.get("PCB").bounding_box()
    if any(
        abs(actual - p.wall) > 1e-5
        for actual in (
            pcb_box.min.X - case_box.min.X,
            case_box.max.X - pcb_box.max.X,
            pcb_box.min.Y - case_box.min.Y,
            case_box.max.Y - pcb_box.max.Y,
        )
    ):
        failures.append("The case perimeter does not follow the PCB plus its walls")

    for item in m.items:
        if not item.shape.is_valid or volume(item.shape) <= 0:
            failures.append(f"Invalid or empty {item.name}")
        if item.kind == "printed" and len(item.shape.solids()) != 1:
            failures.append(f"Printed part is not one connected solid: {item.name}")
    for a, b in combinations(m.items, 2):
        if not overlaps(a.shape, b.shape):
            continue
        common = a.shape & b.shape
        if volume(common) <= 1e-5:
            continue
        allowance = m.fastener_allowances.get(frozenset((a.name, b.name)))
        if allowance is not None and volume(common - allowance) <= 1e-5:
            continue
        failures.append(f"Interference: {a.name} / {b.name}: {volume(common):.6f} mm3")

    reserve = m.probes["battery cycle reserve"]
    for item in m.items:
        if (
            item.name != "battery"
            and overlaps(reserve, item.shape)
            and volume(reserve & item.shape) > 1e-5
        ):
            failures.append(f"Battery cycling reserve intersects {item.name}")
    pack = m.get("battery").bounding_box()
    footprint = block(
        pack.min.X,
        pack.max.X,
        pack.min.Y,
        pack.max.Y,
        p.pcb_bottom,
        p.pcb_bottom + 0.05,
    )
    if volume((footprint - m.get("PCB")) - m.probes["USB locator bores"]) > 1e-5:
        failures.append("The full battery footprint is not covered by PCB")
    pocket = m.probes["rear battery pocket"]
    pocket_cavity = m.probes["rear battery pocket cavity"]
    if volume(pocket - m.get("rear")) > 1e-5:
        failures.append("The battery pocket is not integrated into the rear case")
    if volume(reserve - pocket_cavity) > 1e-5:
        failures.append("The battery cycling reserve does not fit the rear pocket")
    pocket_box = pocket.bounding_box()
    if pocket_box.min.Z > p.wall or abs(pocket_box.max.Z - p.battery_ceiling) > 1e-6:
        failures.append("The rear battery pocket is unsupported or the wrong height")
    horizontal_fences = m.probes.get("rear battery horizontal fences")
    vertical_fence_zones = m.probes.get("rear battery vertical fence zones")
    if horizontal_fences is None or vertical_fence_zones is None:
        failures.append("The battery retention is not split into horizontal fences")
    else:
        if len(horizontal_fences.solids()) != 2:
            failures.append("The two horizontal battery fences are incomplete")
        if volume(horizontal_fences & vertical_fence_zones) > 1e-5:
            failures.append("Vertical battery fences remain")
        if volume(horizontal_fences - m.get("rear")) > 1e-5:
            failures.append("The horizontal battery fences are not integrated")

    glass = m.get("display glass") + m.get("display active surface")
    maximum = m.probes["display maximum"]
    for item in m.items:
        if (
            item.name
            not in {"display glass", "display active surface", "factory display FPC"}
            and overlaps(maximum, item.shape)
            and volume(maximum & item.shape) > 1e-5
        ):
            failures.append(f"Maximum display envelope intersects {item.name}")
    box = glass.bounding_box()
    contact = block(
        box.min.X,
        box.max.X,
        box.min.Y,
        box.max.Y,
        p.pcb_top - 0.005,
        p.pcb_top,
    )
    if volume(contact - (m.get("PCB") + m.probes["display PCB slot"])) > 1e-5:
        failures.append("The PCB does not support the display outside its cable slot")
    pocket = m.probes["front screen pocket"]
    placer = m.probes["front screen placer"]
    active_aperture = m.probes["front active aperture"]
    pocket_top = p.body_top - p.display_mask_thickness
    if abs(pocket_top - maximum.bounding_box().max.Z - p.display_mask_clearance) > 1e-6:
        failures.append("The front mask is not held at its display clearance")
    active_box = m.get("display active surface").bounding_box()
    aperture_box = active_aperture.bounding_box()
    if any(
        abs(actual - expected) > 1e-6
        for actual, expected in (
            (aperture_box.min.X, active_box.min.X + p.display_mask_overlap),
            (aperture_box.max.X, active_box.max.X - p.display_mask_overlap),
            (aperture_box.min.Y, active_box.min.Y + p.display_mask_overlap),
            (aperture_box.max.Y, active_box.max.Y - p.display_mask_overlap),
        )
    ):
        failures.append(
            "The front aperture is not inset within the active display area"
        )
    screen_borders = (
        aperture_box.min.Y - case_box.min.Y,
        aperture_box.min.X - case_box.min.X,
        case_box.max.X - aperture_box.max.X,
    )
    if any(abs(border - p.screen_border) > 1e-5 for border in screen_borders):
        failures.append("The screen top, left and right borders are not equal")
    active_sightline = block(
        aperture_box.min.X,
        aperture_box.max.X,
        aperture_box.min.Y,
        aperture_box.max.Y,
        pocket_top + 1e-4,
        p.body_top + 0.1,
    )
    panel_sightline = block(
        -p.panel_width / 2,
        p.panel_width / 2,
        p.display_center_y - p.panel_length / 2,
        p.display_center_y + p.panel_length / 2,
        pocket_top + 1e-4,
        p.body_top,
    )
    bezel_sightline = panel_sightline - active_sightline
    front = m.get("front")
    if volume(maximum - pocket) > 1e-5:
        failures.append(
            "The full display tolerance envelope does not fit the front pocket"
        )
    if volume(active_sightline & front) > 1e-5:
        failures.append("The front mask blocks the active display area")
    exposed_bezel = bezel_sightline - front
    exposed_bezel_volume = volume(exposed_bezel)
    if exposed_bezel_volume > 1e-5:
        exposed_box = exposed_bezel.bounding_box()
        failures.append(
            "The front aperture exposes "
            f"{exposed_bezel_volume:.6f}mm3 of bezel at "
            f"X[{exposed_box.min.X:.3f},{exposed_box.max.X:.3f}] "
            f"Y[{exposed_box.min.Y:.3f},{exposed_box.max.Y:.3f}] "
            f"Z[{exposed_box.min.Z:.3f},{exposed_box.max.Z:.3f}]"
        )
    if volume(placer - front) > 1e-5:
        failures.append("The shallow screen placer is not integrated into the front")
    if any(item.name == "display locator frame" for item in m.items):
        failures.append("A separate display locator frame remains")
    if {item.name for item in m.items if item.kind == "printed"} != {"front", "rear"}:
        failures.append(
            "The compact enclosure must have only front and rear printed parts"
        )
    display_relief_limits = (
        ("display envelope", maximum),
        ("display pocket", pocket),
        ("display placer", placer),
    )
    other_relief_limits = (
        ("factory display FPC", m.get("factory display FPC")),
        ("display FPC passage", m.probes["front cable passage"]),
        ("display FPC sightline", m.probes["front cable sightline"]),
        ("GNSS component reserve", m.probes["GNSS component exclusion"]),
    )
    tail_top = p.pcb_top + tail_envelope_height
    relief_top = p.pcb_top + p.front_tht_clearance
    for ref, board_x, board_y, width, length in p.front_tht_fields:
        tail_name = f"{ref} top tail envelope"
        relief_name = f"front {ref} relief"
        roof_name = f"front {ref} residual roof"
        if any(
            name not in m.probes for name in (tail_name, relief_name, roof_name)
        ):
            failures.append(f"The front {ref} tail relief geometry is missing")
            continue
        tail = m.probes[tail_name]
        relief = m.probes[relief_name]
        roof = m.probes[roof_name]
        x, y = p.pcb_to_model(board_x, board_y)
        plan = (
            x - width / 2,
            x + width / 2,
            y - length / 2,
            y + length / 2,
        )
        expected_bounds = (
            ("tail", tail, (*plan, p.pcb_top, tail_top)),
            ("relief", relief, (*plan, p.pcb_top, relief_top)),
            ("roof", roof, (*plan, relief_top, p.body_top)),
        )
        for geometry_name, shape, expected in expected_bounds:
            box = shape.bounding_box()
            actual = (
                box.min.X,
                box.max.X,
                box.min.Y,
                box.max.Y,
                box.min.Z,
                box.max.Z,
            )
            if any(
                abs(value - target) > 1e-6
                for value, target in zip(actual, expected, strict=True)
            ):
                failures.append(
                    f"The front {ref} {geometry_name} bounds do not match the PCB field"
                )
        relief_box = relief.bounding_box()
        for region_name, region in display_relief_limits:
            separation = relief_box.min.Y - region.bounding_box().max.Y
            if separation <= 1e-6:
                failures.append(
                    f"The front {ref} relief is not separated from the {region_name}"
                )
        for region_name, region in other_relief_limits:
            if volume(relief & region) > 1e-5:
                failures.append(
                    f"The front {ref} relief intersects the {region_name}"
                )
        if volume(tail - relief) > 1e-5:
            failures.append(
                f"The front {ref} relief does not contain its tail envelope"
            )
        if volume(relief & front) > 1e-5:
            failures.append(f"The front {ref} relief is blocked")
        if volume(roof - front) > 1e-5:
            failures.append(f"The front {ref} residual roof is incomplete")

    for name in (
        "USB-C reference",
        "microSD socket reference",
        "microSD card",
        "side switch reference",
        "MCU module",
        "PMIC reference",
    ):
        part = (
            m.probes["USB shell underside"]
            if name == "USB-C reference"
            else m.get(name)
        ).bounding_box()
        if (
            part.min.Z < p.component_bay_bottom - 1e-5
            or part.max.Z > p.pcb_bottom + 1e-5
        ):
            failures.append(f"{name} is outside the underside component bay")
    if volume(m.get("MCU module") & m.get("rear")) > 1e-5:
        failures.append("The MCU module intersects the rear case")

    ground = m.probes["GNSS ground region"]
    if volume(ground - m.get("PCB")) > 1e-5:
        failures.append("The reduced GNSS ground region is not intact in the PCB")
    zone = m.probes["GNSS component exclusion"]
    for item in m.items:
        if (
            item.name not in {"front", "rear", "PCB", "DAN-F10N"}
            and overlaps(zone, item.shape)
            and volume(zone & item.shape) > 1e-5
        ):
            failures.append(f"Antenna region contains {item.name}")
    antenna = m.get("DAN-F10N").bounding_box()
    if (
        abs(antenna.min.Z - (p.pcb_bottom - p.gnss_height)) > 1e-6
        or abs(antenna.max.Z - p.pcb_bottom) > 1e-6
    ):
        failures.append("The antenna is not mounted on the PCB underside")
    antenna_gap = m.get("DAN-F10N").distance_to(m.get("rear"))
    if abs(antenna_gap - p.gnss_clearance) > 1e-5:
        failures.append(f"Antenna rear-case gap is {antenna_gap:.4f}mm")
    case = (m.get("front") + m.get("rear")).bounding_box()
    if case.max.Z > p.body_top + 1e-6:
        failures.append("The case has a raised antenna bulge")
    if abs((case.max.X - case.min.X) - p.width) > 1e-5:
        failures.append("The rounded case width changed")
    rear_box = m.get("rear").bounding_box()
    if rear_box.max.Z > p.seam + 1e-6:
        failures.append("The rear case still has material floating above its rim")
    rear_pillars = m.probes.get("rear PCB support pillars")
    front_pillars = m.probes.get("front PCB support pillars")
    if rear_pillars is None or front_pillars is None:
        failures.append("The paired PCB support pillars are missing")
    else:
        if len(rear_pillars.solids()) != 4 or len(front_pillars.solids()) != 4:
            failures.append("The four paired PCB support pillars are incomplete")
        rear_pillar_box = rear_pillars.bounding_box()
        front_pillar_box = front_pillars.bounding_box()
        if (
            abs(rear_pillar_box.min.Z - (p.wall - 0.1)) > 1e-6
            or abs(rear_pillar_box.max.Z - p.pcb_bottom) > 1e-6
            or rear_pillars.distance_to(m.get("PCB")) > 1e-6
        ):
            failures.append("The rear pillars do not support the PCB underside")
        if (
            abs(front_pillar_box.min.Z - p.pcb_top) > 1e-6
            or abs(front_pillar_box.max.Z - (p.body_top - p.wall + 0.2)) > 1e-6
            or front_pillars.distance_to(m.get("PCB")) > 1e-6
        ):
            failures.append("The front pillars do not retain the PCB top")
        if volume(rear_pillars - m.get("rear")) > 1e-5:
            failures.append(
                "The rear PCB pillars are not integrated into the rear case"
            )
        if volume(front_pillars - m.get("front")) > 1e-5:
            failures.append(
                "The front PCB pillars are not integrated into the front case"
            )
        if p.pcb_pillar_radius <= p.pcb_boss_clearance_radius:
            failures.append("The PCB pillars do not extend beyond the PCB clearances")
    front_bosses = m.probes.get("front self-tap boss envelopes")
    front_pilots = m.probes.get("front self-tap pilots")
    if front_bosses is None or front_pilots is None:
        failures.append("Long front self-tapping bosses and pilot holes are missing")
    else:
        if len(front_bosses.solids()) != 4 or len(front_pilots.solids()) != 4:
            failures.append("The four front self-tapping bosses are incomplete")
        pilot_box = front_pilots.bounding_box()
        if abs(pilot_box.size.Z - p.self_tap_engagement) > 1e-6:
            failures.append("The front self-tapping pilot engagement is too short")
        front_boss_material = front_bosses - front_pilots
        if volume(front_boss_material - m.get("front")) > 1e-5:
            failures.append(
                "The self-tapping boss material is not integrated into the front"
            )
        if volume(front_pilots & m.get("front")) > 1e-5:
            failures.append("The self-tapping pilot holes are blocked")
        if p.mount_boss_radius - p.self_tap_pilot_radius < 1.2:
            failures.append("The self-tapping bosses lack radial wall thickness")
    pcb_holes = m.probes["PCB mounting holes"]
    pcb_clearances = m.probes["PCB mounting clearances"]
    pcb_shafts = m.probes["case screw PCB shafts"]
    if (
        len(pcb_holes.solids()) != 4
        or len(pcb_clearances.solids()) != 4
        or len(pcb_shafts.solids()) != 4
    ):
        failures.append("The four PCB corner screw paths are incomplete")
    expected_mounts = sorted(p.mount_positions)
    actual_mounts = sorted(
        (
            (solid.bounding_box().min.X + solid.bounding_box().max.X) / 2,
            (solid.bounding_box().min.Y + solid.bounding_box().max.Y) / 2,
        )
        for solid in pcb_clearances.solids()
    )
    if any(
        abs(actual_x - expected_x) > 1e-6 or abs(actual_y - expected_y) > 1e-6
        for (actual_x, actual_y), (expected_x, expected_y) in zip(
            actual_mounts, expected_mounts, strict=True
        )
    ):
        failures.append("The screw paths miss the mechanical PCB corner coordinates")
    for outline_name in ("PCB proposed outline", "PCB fitted outline"):
        if volume(pcb_clearances - m.probes[outline_name]) > 1e-5:
            failures.append(f"The mounting holes break through the {outline_name}")
    if (
        volume(pcb_shafts - pcb_holes) > 1e-5
        or volume(pcb_shafts & m.get("PCB")) > 1e-5
    ):
        failures.append("The case screws do not pass through the PCB holes")
    if any(item.name.startswith("PCB screw") for item in m.items):
        failures.append("Separate PCB screws remain in the compact enclosure")
    for i in range(1, 5):
        screw_name = f"case screw {i}"
        screw_box = m.get(screw_name).bounding_box()
        if abs(screw_box.min.Z - 0.2) > 1e-6:
            failures.append(f"Case screw {i} does not enter from the bottom")
        key = frozenset((screw_name, "front"))
        if key not in m.fastener_allowances:
            failures.append(f"Case screw {i} does not self-tap into the front boss")
        if frozenset((screw_name, "rear")) in m.fastener_allowances:
            failures.append(f"Case screw {i} still threads into the rear boss")

    if volume(m.probes["inserted factory tail"] - m.get("factory display FPC")) > 1e-5:
        failures.append("Inserted tail is not part of the actual factory FPC")
    if m.get("factory display FPC").distance_to(m.get("PCB")) < 0.3 - 1e-5:
        failures.append("The PCB slot leaves less than 0.3 mm nominal FPC clearance")
    chamfered_width = p.width - 2 * p.case_chamfer
    if abs(face_width_at_z(m.get("rear"), 0) - chamfered_width) > 1e-5:
        failures.append("The rear exterior bottom chamfer is missing")
    if abs(face_width_at_z(m.get("front"), p.body_top) - chamfered_width) > 1e-5:
        failures.append("The front exterior top chamfer is missing")
    if (
        volume(m.probes["inserted factory tail"] - m.probes["direct connector cavity"])
        > 1e-5
    ):
        failures.append("Factory tail exceeds the direct connector cavity")
    if abs(m.flex_spine.length - p.flex_length) > 1e-6:
        failures.append("Factory tail developed length changed")
    panel_north = p.panel_north
    if m.flex_spine.bounding_box().max.Y <= panel_north:
        failures.append("The factory tail does not face north")
    expected_entry = p.panel_bottom + 0.15 - 2 * p.flex_radius
    if abs(m.insertion_tip.Z - expected_entry) > 1e-6:
        failures.append("Factory tail misses the underside connector entry")
    cover = m.probes["front cable cover"]
    if volume(m.probes["front cable sightline"] - cover) > 1e-5:
        failures.append("The front shell does not conceal the display cable")
    if cover.distance_to(m.get("factory display FPC")) < 0.2 - 1e-5:
        failures.append("The front cable cover is too close to the display cable")
    usb = m.get("USB-C reference").bounding_box()
    card = m.get("microSD card").bounding_box()
    if (
        abs(usb.max.X - p.usb_shell_face_x) > 1e-6
        or abs(usb.min.X - (p.usb_shell_face_x - p.usb_body_depth)) > 1e-6
        or abs(usb.size.Y - p.usb_tab_width_max) > 1e-6
        or abs(usb.min.Z - (p.pcb_bottom - p.usb_body_height)) > 1e-6
        or abs(usb.max.Z - (p.pcb_bottom + p.usb_peg_length_max)) > 1e-6
    ):
        failures.append("The USB-C proxy does not match its specified shell envelope")
    for y in (
        p.usb_center_y - p.usb_face_width / 2,
        p.usb_center_y + p.usb_face_width / 2,
    ):
        if usb.max.X > p.case_side_x(y) + 1e-6:
            failures.append(
                "The USB-C outer face protrudes through the rounded case side"
            )
    max_shell = block(
        p.usb_shell_face_x - p.usb_body_depth,
        p.usb_shell_face_x,
        p.usb_center_y - p.usb_tab_width_max / 2,
        p.usb_center_y + p.usb_tab_width_max / 2,
        p.pcb_bottom - p.usb_body_height - p.usb_height_tolerance,
        p.pcb_bottom,
    )
    usb_relief = m.probes["rear USB-C relief"]
    relief_box = usb_relief.bounding_box()
    if (
        relief_box.min.Z
        > p.pcb_bottom
        - p.usb_body_height
        - p.usb_height_tolerance
        - p.usb_relief_clearance
        + 1e-6
        or relief_box.min.X >= usb.min.X
        or relief_box.max.X <= usb.max.X
        or relief_box.min.Y >= usb.min.Y
        or relief_box.max.Y <= usb.max.Y
        or relief_box.max.Z <= p.pcb_bottom
        or volume(max_shell - usb_relief) > 1e-5
        or volume(usb_relief & m.get("rear")) > 1e-5
    ):
        failures.append("The rear USB-C port does not clear the maximum shell")
    if usb.min.X >= p.pcb_width / 2 or card.max.X <= p.pcb_width / 2:
        failures.append("USB-C and microSD do not reach the right PCB edge")
    tab = m.probes["rear compliant button"]
    relief = m.probes["compliant button relief"]
    actuator = m.probes["button actuator"]
    switch_shape = m.get("side switch reference")
    if len(tab.solids()) != 1 or volume(tab - m.get("rear")) > 1e-5:
        failures.append("The compliant button is not integrated into the rear case")
    if p.button_slot < 0.5 or volume(relief & m.get("rear")) > 1e-5:
        failures.append("The compliant button relief is not printable or fully open")
    switch_gap = switch_shape.bounding_box().min.X - actuator.bounding_box().max.X
    if abs(switch_gap - p.button_switch_gap) > 1e-6:
        failures.append("The compliant actuator rest gap changed")
    pressed_actuator = m.probes["button pressed actuator"]
    if volume(pressed_actuator & switch_shape) <= 1e-5:
        failures.append("The compliant button travel does not actuate the switch")
    fixed_rear = m.get("rear") - tab
    if any(
        volume(pressed_actuator & fixed_shape) > 1e-5
        for fixed_shape in (fixed_rear, m.get("front"), m.get("PCB"))
    ):
        failures.append("The compliant actuator collides during travel")
    left_case = -p.case_side_x(p.button_center_y)
    if tab.bounding_box().min.X > left_case + 1e-6 or usb.min.X <= 0:
        failures.append("The compliant button and IO ports are not on opposite sides")
    if failures:
        raise ValueError("\n".join(failures))
    return make_report(m, antenna_gap)

"""Bare panel and exact-length direct factory FPC connection."""

from math import pi

from build123d import Edge, Face, Plane, Pos, Vector, Wire, extrude
from shapes import block, round_prism


def factory_flex(p):
    """North-facing 180-degree fold with the exact 1.4 mm bend radius."""
    root_y = p.display_center_y + p.panel_length / 2
    root_z = p.panel_bottom + 0.15
    straight = p.flex_length - pi * p.flex_radius - p.flex_stiffener
    if straight <= 0:
        raise ValueError("The bend and stiffener exceed the factory tail length")
    turn_y = root_y + straight
    end_z = root_z - 2 * p.flex_radius
    tip_y = turn_y - p.flex_stiffener
    r = p.flex_radius
    yz = Plane(origin=(-6.71, 0, 0), x_dir=(0, 1, 0), z_dir=(1, 0, 0))
    center_z = root_z - r
    outer, inner = r + 0.07, r - 0.07
    edges = [
        Edge.make_three_point_arc(
            (turn_y, center_z + outer),
            (turn_y + outer, center_z),
            (turn_y, center_z - outer),
        ),
        Edge.make_line((turn_y, center_z - outer), (turn_y, center_z - inner)),
        Edge.make_three_point_arc(
            (turn_y, center_z - inner),
            (turn_y + inner, center_z),
            (turn_y, center_z + inner),
        ),
        Edge.make_line((turn_y, center_z + inner), (turn_y, center_z + outer)),
    ]
    bend = extrude(yz * Face(Wire(edges)), amount=12.5, dir=(1, 0, 0))
    root = block(-7.36, 6.44, root_y, turn_y, root_z - 0.07, root_z + 0.07)
    stiff = block(-6.71, 5.79, tip_y, turn_y, end_z - 0.15, end_z + 0.15)
    a, b = Vector(-0.46, root_y, root_z), Vector(-0.46, turn_y, root_z)
    c, d = Vector(-0.46, turn_y, end_z), Vector(-0.46, tip_y, end_z)
    spine = Wire(
        [
            Edge.make_line(a, b),
            Edge.make_three_point_arc(b, Vector(-0.46, turn_y + r, center_z), c),
            Edge.make_line(c, d),
        ]
    )
    return root + bend + stiff, spine, d


def add_display(m, front, pcb):
    p = m.parameters
    panel_y0 = p.display_center_y - p.panel_length / 2
    panel_y1 = p.display_center_y + p.panel_length / 2
    glass = block(
        -p.panel_width / 2,
        p.panel_width / 2,
        panel_y0,
        panel_y1,
        p.panel_bottom,
        p.panel_bottom + p.display_thickness,
    )
    active = block(
        -p.active_width / 2,
        p.active_width / 2,
        p.active_center_y - p.active_length / 2,
        p.active_center_y + p.active_length / 2,
        p.panel_bottom + 0.98,
        p.panel_bottom + 1,
    )
    m.add("display glass", glass - active, "#292e32")
    m.add("display active surface", active, "#e0e2d7")
    m.probes["display maximum"] = block(
        -p.panel_width / 2 - 0.1,
        p.panel_width / 2 + 0.1,
        panel_y0 - 0.1,
        panel_y1 + 0.1,
        p.panel_bottom,
        p.panel_bottom + p.display_thickness_max,
    )
    flex, m.flex_spine, m.insertion_tip = factory_flex(p)
    m.add("factory display FPC", flex, "#d8a637")
    tip_y, entry_z = m.insertion_tip.Y, m.insertion_tip.Z
    socket = block(
        -8.51,
        7.59,
        tip_y - 2,
        tip_y + p.connector_insertion,
        p.pcb_bottom - 2,
        p.pcb_bottom,
    )
    cavity = block(
        -6.86,
        5.94,
        tip_y - 0.1,
        tip_y + p.connector_insertion + 0.05,
        entry_z - 0.2,
        entry_z + 0.2,
    )
    m.add("direct FH12 connector reference", socket - cavity, "#42484c")
    m.probes["direct connector cavity"] = cavity
    m.probes["inserted factory tail"] = block(
        -6.71,
        5.79,
        tip_y,
        tip_y + p.connector_insertion,
        entry_z - 0.15,
        entry_z + 0.15,
    )
    m.probes["factory stiffener"] = block(
        -6.71,
        5.79,
        tip_y,
        tip_y + p.flex_stiffener,
        entry_z - 0.15,
        entry_z + 0.15,
    )
    # The fold passes through a PCB slot and mates on the protected underside.
    # Grow mainly across the cable, not toward J5 at the south edge.
    fbox = flex.bounding_box()
    slot_x0, slot_x1 = fbox.min.X - 0.65, fbox.max.X + 0.65
    slot_y0, slot_y1 = panel_y1 - 0.42, fbox.max.Y + 0.32
    slot = Pos((slot_x0 + slot_x1) / 2, 0, 0) * round_prism(
        slot_x1 - slot_x0,
        slot_y1 - slot_y0,
        p.fpc_slot_corner_radius,
        (slot_y0 + slot_y1) / 2,
        p.pcb_bottom - 0.1,
        p.pcb_top + 0.3,
    )
    pcb = pcb - slot
    m.probes["display PCB slot"] = slot
    cable_passage = block(
        fbox.min.X - 0.3,
        fbox.max.X + 0.3,
        panel_y1 - 0.3,
        fbox.max.Y + 0.3,
        p.pcb_top - 0.1,
        p.display_mask_bottom,
    )
    front = front - cable_passage
    m.probes["front cable passage"] = cable_passage
    m.probes["front screen placer"] = m.probes["front screen placer"] - cable_passage
    cover = block(
        -28,
        28,
        panel_y1,
        fbox.max.Y + 0.5,
        p.body_top - p.cable_cover,
        p.body_top,
    )
    front = front + cover
    m.probes["front cable cover"] = cover
    m.probes["front cable sightline"] = block(
        fbox.min.X - 0.1,
        fbox.max.X + 0.1,
        panel_y1,
        fbox.max.Y + 0.1,
        p.body_top - p.cable_cover,
        p.body_top,
    )
    return front, pcb

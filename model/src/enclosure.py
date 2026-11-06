"""Shell, PCB outline, and rear mounting geometry."""

from build123d import chamfer
from shapes import block, pin, prism, profile, round_prism


def make_shell(m):
    p = m.parameters
    # Both halves keep one rounded-rectangle exterior. The antenna is inside
    # the rear cavity, so the front has no local dome or raised head.
    outer = profile(p)
    inner = profile(p, p.wall)
    rear_outer = prism(outer, 0, p.seam)
    rear_edges = [
        edge
        for edge in rear_outer.edges()
        if abs(edge.bounding_box().min.Z) < 1e-6
        and abs(edge.bounding_box().max.Z) < 1e-6
    ]
    rear = chamfer(rear_edges, length=p.case_chamfer)
    rear = rear - prism(inner, p.wall, p.seam + 1)

    front_base = p.seam + 0.2
    front_outer = prism(outer, front_base, p.body_top)
    front_edges = [
        edge
        for edge in front_outer.edges()
        if abs(edge.bounding_box().min.Z - p.body_top) < 1e-6
        and abs(edge.bounding_box().max.Z - p.body_top) < 1e-6
    ]
    front = chamfer(front_edges, length=p.case_chamfer)
    front = front - prism(inner, front_base - 0.1, p.body_top - p.wall)
    pocket_width = p.panel_width + 2 * p.display_pocket_clearance
    pocket_length = p.panel_length + 2 * p.display_pocket_clearance
    pocket_top = p.body_top - p.display_mask_thickness
    screen_pocket = round_prism(
        pocket_width,
        pocket_length,
        p.display_pocket_clearance,
        p.display_center_y,
        p.panel_bottom - 2,
        pocket_top,
    )
    screen_placer = round_prism(
        pocket_width + 2 * p.display_placer_wall,
        pocket_length + 2 * p.display_placer_wall,
        p.display_pocket_clearance + p.display_placer_wall,
        p.display_center_y,
        p.body_top - p.wall,
        pocket_top,
    ) - round_prism(
        pocket_width,
        pocket_length,
        p.display_pocket_clearance,
        p.display_center_y,
        p.body_top - p.wall - 0.1,
        pocket_top + 0.1,
    )
    active_aperture = block(
        -p.active_width / 2 + p.display_mask_overlap,
        p.active_width / 2 - p.display_mask_overlap,
        p.active_center_y - p.active_length / 2 + p.display_mask_overlap,
        p.active_center_y + p.active_length / 2 - p.display_mask_overlap,
        p.panel_bottom - 2,
        p.body_top + 0.1,
    )
    front = front - screen_pocket
    front = front + screen_placer
    front = front - active_aperture
    m.probes["front screen pocket"] = screen_pocket
    m.probes["front screen placer"] = screen_placer
    m.probes["front active aperture"] = active_aperture

    return rear, front


def mount_board(m, rear, front):
    p = m.parameters
    pcb_outline = round_prism(
        p.pcb_width,
        p.pcb_length,
        p.pcb_corner_radius,
        p.pcb_center_y,
        p.pcb_bottom,
        p.pcb_top,
    )
    m.probes["PCB proposed outline"] = pcb_outline
    pcb = pcb_outline & prism(profile(p, p.wall), p.pcb_bottom - 0.1, p.pcb_top + 0.1)
    m.probes["PCB fitted outline"] = pcb

    screw_positions = p.mount_positions
    rear_pillars = None
    front_pillars = None
    front_bosses = None
    front_pilots = None
    pcb_holes = None
    pcb_clearances = None
    pcb_shafts = None
    for i, (x, y) in enumerate(screw_positions):
        pilot_top = p.body_top - 0.5
        pilot_bottom = pilot_top - p.self_tap_engagement
        rear_boss_cutter = pin(
            x, y, p.wall - 0.2, p.seam + 0.1, p.pcb_boss_clearance_radius
        )
        rear_pillar = (
            pin(
                x,
                y,
                p.wall - 0.1,
                p.pcb_bottom,
                p.pcb_pillar_radius,
            )
            - rear_boss_cutter
        )
        front_pillar = (
            pin(
                x,
                y,
                p.pcb_top,
                p.body_top - p.wall + 0.2,
                p.pcb_pillar_radius,
            )
            - m.probes["front screen pocket"]
        )
        front_boss = pin(
            x,
            y,
            pilot_bottom,
            p.body_top - p.wall + 0.2,
            p.mount_boss_radius,
        )
        front_pilot = pin(x, y, pilot_bottom, pilot_top, p.self_tap_pilot_radius)
        pilot_cutter = pin(x, y, pilot_bottom - 0.1, pilot_top, p.self_tap_pilot_radius)
        pcb_hole = pin(
            x,
            y,
            p.pcb_bottom - 0.1,
            p.pcb_top + 0.1,
            p.pcb_boss_clearance_radius,
        )
        pcb_clearance = pin(
            x,
            y,
            p.pcb_bottom,
            p.pcb_top,
            p.pcb_boss_clearance_radius,
        )
        pcb_shaft = pin(x, y, p.pcb_bottom, p.pcb_top, 1)
        rear = rear + rear_pillar
        rear = rear - pin(x, y, -0.1, 1.5, p.mount_head_radius + 0.1)
        rear = rear - rear_boss_cutter
        front = front + front_boss + front_pillar
        front = front - pilot_cutter
        pcb = pcb - pcb_hole
        screw_name = f"case screw {i + 1}"
        m.add(
            screw_name,
            pin(x, y, 1.39, pilot_top, 1) + pin(x, y, 0.2, 1.4, p.mount_head_radius),
            "#90979d",
            "hardware",
        )
        m.fastener_allowances[frozenset((screw_name, "front"))] = pin(
            x, y, pilot_bottom, pilot_top, 1.01
        )
        rear_pillars = (
            rear_pillar if rear_pillars is None else rear_pillars + rear_pillar
        )
        front_pillar = front_pillar - pilot_cutter
        front_pillars = (
            front_pillar if front_pillars is None else front_pillars + front_pillar
        )
        front_bosses = front_boss if front_bosses is None else front_bosses + front_boss
        front_pilots = (
            front_pilot if front_pilots is None else front_pilots + front_pilot
        )
        pcb_holes = pcb_hole if pcb_holes is None else pcb_holes + pcb_hole
        pcb_clearances = (
            pcb_clearance if pcb_clearances is None else pcb_clearances + pcb_clearance
        )
        pcb_shafts = pcb_shaft if pcb_shafts is None else pcb_shafts + pcb_shaft
    m.probes["rear PCB support pillars"] = rear_pillars
    m.probes["front PCB support pillars"] = front_pillars
    m.probes["front self-tap boss envelopes"] = front_bosses
    m.probes["front self-tap pilots"] = front_pilots
    m.probes["PCB mounting holes"] = pcb_holes
    m.probes["PCB mounting clearances"] = pcb_clearances
    m.probes["case screw PCB shafts"] = pcb_shafts

    half_width = p.battery_reserve_width / 2
    half_length = p.battery_reserve_length / 2
    inner_x = half_width + p.battery_pocket_clearance
    inner_y = half_length + p.battery_pocket_clearance
    outer_x = inner_x + p.battery_pocket_wall
    outer_y = inner_y + p.battery_pocket_wall
    south_fence = block(
        -outer_x,
        outer_x,
        p.battery_center_y - outer_y,
        p.battery_center_y - inner_y,
        p.wall - 0.1,
        p.battery_ceiling,
    )
    north_fence = block(
        -outer_x,
        outer_x,
        p.battery_center_y + inner_y,
        p.battery_center_y + outer_y,
        p.wall - 0.1,
        p.battery_ceiling,
    )
    pocket_cavity = block(
        -inner_x,
        inner_x,
        p.battery_center_y - inner_y,
        p.battery_center_y + inner_y,
        p.wall - 0.2,
        p.battery_ceiling + 0.1,
    )
    vertical_fence_zones = block(
        -outer_x,
        -inner_x,
        p.battery_center_y - inner_y,
        p.battery_center_y + inner_y,
        p.wall - 0.1,
        p.battery_ceiling,
    ) + block(
        inner_x,
        outer_x,
        p.battery_center_y - inner_y,
        p.battery_center_y + inner_y,
        p.wall - 0.1,
        p.battery_ceiling,
    )
    pocket = south_fence + north_fence
    rear = rear + pocket
    m.probes["rear battery pocket"] = pocket
    m.probes["rear battery pocket cavity"] = pocket_cavity
    m.probes["rear battery horizontal fences"] = pocket
    m.probes["rear battery vertical fence zones"] = vertical_fence_zones
    return rear, front, pcb

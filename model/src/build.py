"""Locus compact package model. Run with MCP execute_file.

The GNSS receiver and chip antenna are inside the flat front case.
The fitted PCB comes from KiCad STEP. Other spaces are not fit approval.
"""

from build123d import *
from bd_warehouse.fastener import CounterSunkScrew, ClearanceHole
from augura.wall_thickness import wall_thickness_at
from copy import copy
from math import hypot, pi, radians, tan
import itertools
import json

# Case finish sizes. The joint clearance needs a print fit check.
case_edge_bevel = 0.8
display_bevel = 0.4
joint_depth = 1.4
joint_wall = 0.8
joint_gap = 0.2
joint_lip_overlap = 0.8
joint_skirt_overlap = 0.2
joint_lead_run = 0.2
joint_lead_rise = 0.4
screw_size = 'M1.6-0.35'
screw_type = 'iso7046'
screw_length = 12.0
screw_head_extra_depth = 0.2
case_min_wall = 0.8

# Keep the machined board outline independent of molding/printing allowances.
pcb_width, pcb_length, pcb_radius = 44.2, 66.2, 4.1
side_wall, end_wall, board_gap = 1.40, 1.60, 0.20
case_width = pcb_width + 2*(side_wall+board_gap)
case_length = pcb_length + 2*(end_wall+board_gap)
case_radius = pcb_radius + side_wall+board_gap
wall = 1.6                       # unchanged roof, floor, and Z stack
pcb_thickness = 1.6
pcb_step_path = "pcb/build/locus-3d.step"
pcb_fitted_model_count = 91
front_above_display = 1.3
post_radius = 2.6
neck_radius = 1.6
pcb_hole_radius = 1.8
screw_clear_radius = 0.9
pilot_radius = 0.6
pilot_depth = 4.0
mounts = ((-18.5, 30.0), (18.5, 30.0), (-18.5, -30.5))

# The display faces +Z; +X is the user's right. SW401 pushes directly along -X.
# A short key in one window, carried on an internal parallel-leaf suspension.
button_y = 21.20
switch_face_x = 22.20
switch_exposure = 0.84           # Alps SKRTLAE010, Ø2 mm exposed end
switch_travel = (0.10, 0.40)
switch_force_max = 2.1*1.30      # initial maximum, plus KRT-701 §9.1 life tolerance
key_length, key_height, key_thickness = 4.80, 2.70, 0.85
key_proud, key_clearance = 0.35, 0.40
ear_width = 0.95
leaf_length, leaf_thickness, leaf_separation = 8.50, 0.85, 3.50
rest_gap, gap_allowance = 0.14, 0.04
stop_stroke, stop_allowance = 0.72, 0.025
button_pusher_radius = 1.0       # flat Ø2 mm bonded elastomer disk
tip_click_compression = 0.10     # coupon requirement at 2.73 N, not a material property
tip_bulge_radius = 1.48          # maximum allowed loaded radius; qualify the actual disk
button_yz_allowance = 0.20       # assembled registration normal to the stroke
led_x, led_y = 13.0, 26.0
led_radius = 1.05

# LiPol LP543450 pack drawing limits. Growth is not specified.
battery_capacity_mah = 1000
battery_body_width = 34.5
battery_body_length = 51.0
battery_body_height = 5.7
battery_width_space = 35.0
battery_length_space = 52.0
battery_height_space = 6.2
battery_y = 1.25
battery_film = 0.2
battery_air_gap = 0.5
separator_thickness = 0.3
battery_stop_wall = 1.0
battery_stop_height = 1.6
battery_pocket_side_gap = 0.4
battery_pocket_end_gap = 0.5
# JST side-entry header and mated PHR-2. The pins run along Y.
# Allow 0.4 mm at each end of the 9.6 mm mated length.
battery_connector_width = 10.4
battery_connector_length = 6.6
battery_connector_height = 5.4
battery_connector_x = -10.05
battery_connector_y = -29.4
battery_lead_exit_x = 14.5
battery_lead_exit_width = 5.0

# MAX-F10S at 90 degrees on the PCB. Reserve the maximum body and tab.
# Maker limits: 9.8 mm width, 10.7 mm length, and a separate 0.6 mm tab.
receiver_width_space = 11.3
receiver_length_space = 9.8
receiver_height_space = 2.7
receiver_solder = 0.1
receiver_x = 3.7
receiver_y = 13.5

# KYOCERA AVX 9002137. The copper radiator is part of the PCB, not this body.
antenna_width_space = 1.10
antenna_length_space = 0.62
antenna_height_space = 0.50
antenna_solder = 0.10
antenna_x = -0.60
antenna_y = 32.30

# Waveshare Module B bare panel. The tail points to +Y, toward GNSS.
# Retail stock V1/V2 is not known. Use the smaller V2 active area for the mask.
display_width = 37.52
display_length = 32.0
display_height_space = 1.2
display_rotation = 90.0
display_x = 0.0
display_y = -14.3
display_standoff = 3.2
display_pocket_gap = 0.2
active_width = 27.0
active_length = 27.0
active_offset_x = -2.76
mask_overlap = 0.5
display_support_width = 2.0
display_support_length = 26.0
display_support_edge_gap = 0.25
fpc_length_space = 14.6
fpc_root_width_space = 14.0
fpc_thickness = 0.13
fpc_stiffener_width = 12.7
fpc_stiffener_length = 6.5
fpc_stiffener_thickness = 0.33
# The drawing marks a bend zone but gives no numeric bend radius.
fpc_fold_radius_assumed = 1.1
fpc_outgoing = 0.5
# FH12-24S body depth is 6.4 mm. Keep 0.2 mm reserve at each end.
fpc_connector_depth_space = 6.8
fpc_connector_width_space = 18.5
fpc_connector_height_space = 2.4

# NINA maximum body with a separate conservative tab allowance.
nina_width_space = 10.9
nina_length_space = 15.9
nina_nominal_length = 15.0
nina_height = 2.63
nina_x = -8.0
nina_y = -18.7
nina_solder = 0.1
nina_antenna_width = 8.0
nina_antenna_length = 3.1
nina_rf_gap = 10.0

# Molex 1051620001: 1.60 mm height limit plus 0.10 mm solder space.
sd_width_space = 12.0
sd_length_space = 7.0
sd_height_space = 1.7
sd_x = 7.0
sd_y = -14.8
sd_card_offset_y = -5.2
sd_card_width_space = 11.2
sd_card_length_space = 15.3
sd_card_height_space = 1.2
# The loaded card seat is not verified. Keep 0.10 mm around a 1.0 mm card.
sd_card_bottom_space = 0.2

# GCT USB4105-GF-A: 9.09 x 7.50 x 3.46 mm maximum body.
# Keep the larger existing X/Y reserve and the nominal port center.
usb_width = 9.14
usb_depth = 7.60
usb_height = 3.46
usb_nominal_height = 3.31
usb_x = 12.0
usb_face_y = -34.5
usb_port_width = 12.4
usb_port_height = 4.6
usb_port_radius = 0.6

antenna_void_x = (antenna_x-13.0, antenna_x+10.0)
antenna_void_y = (antenna_y-9.30, pcb_length/2)
battery_bottom = wall + battery_film
battery_space_top = battery_bottom + battery_height_space
pcb_bottom = battery_space_top + battery_air_gap + separator_thickness
pcb_top = pcb_bottom + pcb_thickness
display_bottom = pcb_top + display_standoff
display_top = display_bottom + display_height_space
receiver_top = pcb_top + receiver_solder + receiver_height_space
body_top = display_top + front_above_display
display_frame = Location((display_x, display_y, 0), (0, 0, display_rotation))
active_center = (display_frame * Location((active_offset_x, 0, display_top))).position
fpc_return_length = fpc_length_space - fpc_outgoing - pi * fpc_fold_radius_assumed
fpc_tip_x = display_width / 2 + fpc_outgoing - fpc_return_length
fpc_connector_x = fpc_tip_x - 1.0


def rounded_block(width, length, radius, bottom, top):
    return extrude(RectangleRounded(width, length, radius), amount=top-bottom).moved(
        Location((0, 0, bottom)))


def block(width, length, height, x=0, y=0, z=0):
    return Box(width, length, height, align=(Align.CENTER, Align.CENTER, Align.MIN)).moved(
        Location((x, y, z)))


def bore(radius, bottom, top, x, y):
    return Cylinder(radius, top-bottom, align=(Align.CENTER, Align.CENTER, Align.MIN)).moved(
        Location((x, y, bottom)))


def cut_checked(part, tool, label):
    out = part.cut(tool)
    info = measure(out)
    print(label, info['volume'], info['topology']['faces'])
    return out


def fuse_checked(part, tool, label):
    out = part.fuse(tool)
    info = measure(out)
    print(label, info['volume'], info['topology']['faces'])
    return out


button_outer = case_width/2
button_inner = button_outer-side_wall
button_z = pcb_top+1.70
button_bottom, button_top = button_z-key_height/2, button_z+key_height/2
leaf_bottom, leaf_top = pcb_top+2.0, body_top-wall-0.40
ear_bottom = button_z-0.45
key_front = button_outer+key_proud
key_back = key_front-key_thickness
key_end = button_y+1.25
key_start = key_end-key_length
leaf_root = key_start-leaf_length
leaf_out = button_inner-0.40-leaf_thickness
leaf_in = leaf_out-leaf_separation
tip_x = switch_face_x+rest_gap


def brick(x0, x1, y0, y1, z0, z1):
    return block(x1-x0, y1-y0, z1-z0, (x0+x1)/2, (y0+y1)/2, z0)


def pusher_nose():
    return bore(button_pusher_radius, tip_x, key_back, -button_z, button_y).rotate(Axis.Y, 90)


def stop_post():
    return brick(leaf_in-stop_stroke-1.2, leaf_in-stop_stroke, key_start, key_start+ear_width,
                 ear_bottom, body_top-wall+0.2)


def key_ear():
    lower = brick(leaf_in, key_front, key_start, key_start+ear_width, ear_bottom, button_top)
    return lower.fuse(brick(leaf_in, leaf_out+leaf_thickness, key_start, key_start+ear_width,
                            ear_bottom, leaf_top))


def key_pad():
    return brick(key_back, key_front, key_start, key_end, button_bottom, button_top)


def add_controls(front):
    hole = brick(button_inner-0.1, key_front+0.1, key_start-key_clearance, key_end+key_clearance,
                 button_bottom-key_clearance, button_top+key_clearance)
    front = front.cut(hole)
    # Parallel leaves constrain the key orientation without a sliding bearing.
    # The inboard ear sits beyond the side of the stationary switch housing.
    anchor = brick(leaf_in, button_inner+0.20, leaf_root-1.0, leaf_root, leaf_bottom, leaf_top)
    leaves = [brick(x, x+leaf_thickness, leaf_root, key_start, leaf_bottom, leaf_top)
              for x in (leaf_in, leaf_out)]
    moving_key = key_ear().fuse(key_pad())
    front = fuse_checked(front, anchor.fuse(*leaves, moving_key), 'Internal spring and finger key')
    front = fuse_checked(front, stop_post(), 'Key stop')
    return cut_checked(front, bore(led_radius, body_top-wall-0.1, body_top+0.1, led_x, led_y),
                       'Status LED aperture')


def case_ring(outer_inset, inner_inset, bottom, top):
    outer = rounded_block(case_width-2*outer_inset, case_length-2*outer_inset,
                          case_radius-outer_inset, bottom, top)
    inner = rounded_block(case_width-2*inner_inset, case_length-2*inner_inset,
                          case_radius-inner_inset, bottom-0.1, top+0.1)
    return cut_checked(outer, inner, 'Case joint ring')


def opening_bevel(width, length, radius, depth):
    throat = RectangleRounded(width, length, radius).moved(Location((0, 0, -depth)))
    mouth = RectangleRounded(width+2*(depth+0.1), length+2*(depth+0.1),
                             radius+depth+0.1).moved(Location((0, 0, 0.1)))
    tool = loft([throat, mouth], ruled=True)
    measure(tool)
    return tool


def finish_shells(rear, front):
    cap = max(front.faces().filter_by(Axis.Z), key=lambda face: face.center().Z)
    front = front.chamfer(case_edge_bevel, None, cap.outer_wire().edges())
    measure(front)
    floor = min(rear.faces().filter_by(Axis.Z), key=lambda face: face.center().Z)
    rear = rear.chamfer(case_edge_bevel, None, floor.outer_wire().edges())
    measure(rear)

    joint_floor = pcb_bottom-joint_depth
    rear = cut_checked(rear, case_ring(-joint_gap, joint_wall+joint_gap,
                       joint_floor, pcb_bottom+0.1), 'Joint shoulder')
    lip = case_ring(joint_wall+joint_gap, 2*joint_wall+joint_gap,
                    joint_floor-joint_lip_overlap, pcb_bottom)
    lip_floor = min(lip.faces().filter_by(Axis.Z), key=lambda face: face.center().Z)
    lip = lip.chamfer(joint_lead_run, joint_lead_rise,
                      lip_floor.inner_wires()[0].edges(), face=lip_floor)
    measure(lip)
    rear = fuse_checked(rear, lip, 'Rear joint lip')
    front = fuse_checked(front, case_ring(0, joint_wall, joint_floor+joint_gap,
                         pcb_bottom+joint_skirt_overlap), 'Front joint skirt')

    screen = opening_bevel(active_width-2*mask_overlap, active_length-2*mask_overlap,
                           0.6, display_bevel).moved(
                           display_frame*Location((active_offset_x, 0, body_top)))
    front = cut_checked(front, screen, 'Display bezel bevel')

    with BuildPart() as port:
        Box(usb_port_width, 7, usb_port_height)
        fillet(port.edges().filter_by(Axis.Y), radius=usb_port_radius)
    port_center = (usb_x, -case_length/2, pcb_bottom-usb_nominal_height/2)
    throat = port.part.moved(Location(port_center))
    rear = cut_checked(rear, throat, 'Rear USB throat')
    front = cut_checked(front, throat, 'Front USB throat')

    screw = CounterSunkScrew(size=screw_size, length=screw_length,
                             fastener_type=screw_type, simple=True)
    hole = ClearanceHole(fastener=screw, fit='Normal', depth=pcb_bottom, counter_sunk=True)
    entry = max(hole.faces().filter_by(Axis.Z), key=lambda face: face.center().Z)
    extension = extrude(entry, amount=screw_head_extra_depth)
    hole = fuse_checked(hole, extension, 'Screw entry allowance')
    hole = hole.rotate(Axis.X, 180).moved(Location((0, 0, screw_head_extra_depth)))
    for x, y in mounts:
        rear = cut_checked(rear, hole.moved(Location((x, y, 0))), 'Flush screw seat')
    return rear, front


def make_shells():
    rear = rounded_block(case_width, case_length, case_radius, 0, pcb_bottom)
    rear = cut_checked(rear, rounded_block(case_width-2*side_wall, case_length-2*end_wall,
                       case_radius-side_wall, wall, pcb_bottom+0.1), 'Rear cavity')
    front = rounded_block(case_width, case_length, case_radius, pcb_bottom, body_top)
    front = cut_checked(front, rounded_block(case_width-2*side_wall, case_length-2*end_wall,
                        case_radius-side_wall, pcb_bottom-0.1, body_top-wall), 'Front cavity')
    pcb = rounded_block(pcb_width, pcb_length, pcb_radius, pcb_bottom, pcb_top)
    for x, y in mounts:
        rear = fuse_checked(rear, bore(post_radius, wall-0.1, pcb_bottom, x, y), 'Rear post')
        rear = cut_checked(rear, bore(screw_clear_radius, -0.1, pcb_bottom+0.1, x, y), 'Screw path')
        front = fuse_checked(front, bore(post_radius, pcb_top, body_top, x, y), 'Front clamp')
        front = fuse_checked(front, bore(neck_radius, pcb_bottom, pcb_top+0.1, x, y), 'Front neck')
        front = cut_checked(front, bore(pilot_radius, pcb_bottom-0.1,
                            pcb_bottom+pilot_depth, x, y), 'Pilot')
        pcb = cut_checked(pcb, bore(pcb_hole_radius, pcb_bottom-0.1, pcb_top+0.1, x, y), 'PCB hole')
    pocket_width = battery_width_space + 2*battery_pocket_side_gap
    pocket_length = battery_length_space + 2*battery_pocket_end_gap
    stop_top = wall + battery_stop_height
    ring = rounded_block(pocket_width+2*battery_stop_wall, pocket_length+2*battery_stop_wall,
                         0.2+battery_stop_wall, wall-0.1, stop_top).moved(Location((0, battery_y, 0)))
    ring = cut_checked(ring, rounded_block(pocket_width, pocket_length, 0.2,
                       wall-0.2, stop_top+0.1).moved(Location((0, battery_y, 0))), 'Battery stops')
    ring = cut_checked(ring, block(battery_lead_exit_width+1, 3, 3, battery_lead_exit_x,
                       battery_y-pocket_length/2-battery_stop_wall/2, wall-0.2), 'Lead notch')
    rear = fuse_checked(rear, ring, 'Battery pocket')
    pocket = rounded_block(display_width+2*display_pocket_gap, display_length+2*display_pocket_gap,
                           0.6, display_bottom-0.1, display_top+0.2).moved(display_frame)
    front = cut_checked(front, pocket, 'Glass pocket')
    window = rounded_block(active_width-2*mask_overlap, active_length-2*mask_overlap,
                           0.6, pcb_bottom-0.1, body_top+0.1).moved(
                           display_frame * Location((active_offset_x, 0, 0)))
    front = cut_checked(front, window, 'Display window')
    rear, front = finish_shells(rear, front)
    return rear, add_controls(front), pcb


def mount_component(parent, name, shape, placement):
    shape.label = name
    RigidJoint('mount', to_part=shape, joint_location=Location())
    RigidJoint(name, to_part=parent, joint_location=placement)
    parent.joints[name].connect_to(shape.joints['mount'])
    return shape


def folded_fpc():
    with BuildLine(Plane.XZ) as path:
        Line((0, 0), (fpc_outgoing, 0))
        CenterArc((fpc_outgoing, -fpc_fold_radius_assumed), fpc_fold_radius_assumed, 90, -180)
        Line((fpc_outgoing, -2*fpc_fold_radius_assumed),
             (fpc_outgoing-fpc_return_length, -2*fpc_fold_radius_assumed))
    with BuildSketch(Plane.YZ) as profile:
        Rectangle(fpc_root_width_space, fpc_thickness)
    flex = sweep(profile.sketch, path=path.line)
    measure(flex)
    stiffener = block(fpc_stiffener_length, fpc_stiffener_width, fpc_stiffener_thickness,
                      fpc_outgoing-fpc_return_length+fpc_stiffener_length/2, 0,
                      -2*fpc_fold_radius_assumed-fpc_stiffener_thickness/2)
    return fuse_checked(flex, stiffener, 'FPC stiffener space')


def battery_lead_route():
    # Keep the leads between the insulated USB shell and the rear floor.
    start = battery_connector_x+battery_connector_width/2
    low, high = 2.4, 4.95
    cross = brick(start, 19.3, -32, -26.5, low, high)
    rise = brick(start, 3, -31.5, -27.3, high, 7.5)
    slack = brick(19.05, 21.8, -29.5, 0, low, high)
    exit_y = battery_y-battery_length_space/2
    entry = block(battery_lead_exit_width, exit_y+26.5, high-low,
                  battery_lead_exit_x, (exit_y-26.5)/2, low)
    route = fuse_checked(cross, rise, 'Lead rise to plug')
    route = fuse_checked(route, slack, 'Lead space beside pack')
    return fuse_checked(route, entry, 'Lead exit from pack')


def make_components(pcb):
    pieces = {}

    def add(name, shape, x, y, z, frame=None):
        placement = Location((x, y, z))
        if frame is not None:
            placement = frame * placement
        pieces[name] = mount_component(pcb, name, shape, placement)

    add('button_cushion', pusher_nose(), 0, 0, 0)

    add('max_f10s', block(receiver_width_space, receiver_length_space, receiver_height_space),
        receiver_x, receiver_y, pcb_top+receiver_solder)
    add('gnss_antenna', block(antenna_width_space, antenna_length_space, antenna_height_space),
        antenna_x, antenna_y, pcb_top+antenna_solder)
    add('nina_b306', block(nina_width_space, nina_length_space, nina_height),
        nina_x, nina_y, pcb_top+nina_solder)
    add('display', block(display_width, display_length, display_height_space),
        0, 0, display_bottom, frame=display_frame)
    support_side = display_length/2-display_support_width/2-display_support_edge_gap
    for name, side in [('left', support_side), ('right', -support_side)]:
        add('display_support_'+name,
            block(display_support_length, display_support_width, display_standoff),
            active_offset_x, side, pcb_top, frame=display_frame)
    add('display_fpc_space', folded_fpc(), display_width/2, 0, display_bottom,
        frame=display_frame)
    add('display_connector_space', block(fpc_connector_depth_space, fpc_connector_width_space,
        fpc_connector_height_space), fpc_connector_x, 0, pcb_top, frame=display_frame)
    socket = cut_checked(block(sd_width_space, sd_length_space, sd_height_space),
                         block(sd_card_width_space+0.2, 20, sd_card_height_space+0.2,
                               z=sd_card_bottom_space-0.1), 'SD card passage')
    add('sd_socket_space', socket, sd_x, sd_y, pcb_top)
    add('sd_card', block(sd_card_width_space, sd_card_length_space, sd_card_height_space),
        sd_x, sd_y+sd_card_offset_y, pcb_top+sd_card_bottom_space)
    add('usb_c', block(usb_width, usb_depth, usb_height),
        usb_x, usb_face_y+usb_depth/2, pcb_bottom-usb_height)
    add('battery_pack', block(battery_body_width, battery_body_length, battery_body_height),
        0, battery_y, battery_bottom)
    add('rear_insulation', block(battery_width_space+0.6, battery_length_space+0.4, battery_film),
        0, battery_y, wall)
    add('pcb_insulation', block(battery_width_space+0.6, battery_length_space+0.4, separator_thickness),
        0, battery_y, pcb_bottom-separator_thickness)
    add('battery_connector_space', block(battery_connector_width, battery_connector_length,
        battery_connector_height), battery_connector_x, battery_connector_y,
        pcb_bottom-battery_connector_height)
    add('battery_lead_space', battery_lead_route(), 0, 0, 0)
    return pieces


def sampled_case_walls(part, label):
    minimum = None
    count = 0
    excluded = 0
    for face in part.faces():
        points = [face.center()]
        if face.area > 100.0:
            points.extend(face.position_at(u, v)
                          for u in (0.25, 0.5, 0.75) for v in (0.25, 0.5, 0.75))
        for point in points:
            if face.distance_to(point) > 0.000001:
                excluded += 1
                continue
            direction = -face.normal_at(point)
            thickness = wall_thickness_at(part, point, direction)
            if thickness is None:
                continue
            count += 1
            if minimum is None or thickness < minimum['minimum_mm']:
                minimum = {'minimum_mm': thickness, 'point_mm': list(point),
                           'direction': list(direction)}
    assert minimum is not None, label+': no wall samples'
    assert minimum['minimum_mm'] >= case_min_wall-0.000001, (
        label+': wall below '+str(case_min_wall)+' mm: '+str(minimum))
    return {**minimum, 'samples': count, 'off_face_samples_excluded': excluded}


def check_model(rear, front, pcb, pieces):
    all_parts = {'rear_case': rear, 'front_case': front, 'pcb': pcb, **pieces}
    for name, part in all_parts.items():
        assert len(part.solids()) == 1, name+': not one solid'
        assert part.volume > 0, name+': no volume'
    case_walls = {name: sampled_case_walls(part, name)
                  for name, part in (('front_case', front), ('rear_case', rear))}
    allowed = {
        frozenset(('display_fpc_space', 'display_connector_space')),
    }
    collisions = []
    for (name_a, a), (name_b, b) in itertools.combinations(all_parts.items(), 2):
        if frozenset((name_a, name_b)) in allowed:
            continue
        relation = clearance(a, b)
        if relation['intersection_volume'] > 0.0001:
            collisions.append((name_a, name_b, relation['intersection_volume']))
    assert not collisions, str(collisions)
    battery_space = block(battery_width_space, battery_length_space, battery_height_space,
                          0, battery_y, battery_bottom)
    for name, part in all_parts.items():
        if name != 'battery_pack':
            assert clearance(battery_space, part)['intersection_volume'] < 0.0001, 'Battery space: '+name
    service = block(12.6, 22, sd_height_space, sd_x, sd_y-8.5, pcb_top)
    for name, part in all_parts.items():
        if name not in ('sd_card', 'sd_socket_space', 'front_case'):
            assert clearance(service, part)['intersection_volume'] < 0.0001, 'SD service space: '+name
    lead_space = pieces['battery_lead_space']
    assert abs(active_center.X) < 0.000001, 'The active screen is not centered'
    connector_box = pieces['display_connector_space'].bounding_box()
    connector_center = (connector_box.min+connector_box.max)/2
    assert abs(connector_center.X) < 0.000001, 'The display connector is not centered'
    antenna = block(nina_antenna_width, nina_antenna_length, nina_height,
                    nina_x, nina_y-nina_nominal_length/2+nina_antenna_length/2,
                    pcb_top+nina_solder)
    radio = {name: clearance(antenna, part)['clearance'] for name, part in {
        'front_case': front, 'rear_case': rear, 'battery_pack': pieces['battery_pack'],
        'display': pieces['display'], 'max_f10s': pieces['max_f10s'],
    }.items()}
    assert receiver_top < body_top-wall, 'GNSS receiver touches the front roof'
    battery_rf_overlap = max(0.0, min(antenna_void_y[1], battery_y+battery_length_space/2)
                             - max(antenna_void_y[0], battery_y-battery_length_space/2))
    return {
        'case_mm': [case_width, case_length, body_top],
        'total_height_mm': body_top,
        'gnss_receiver_space_mm': [receiver_width_space, receiver_length_space, receiver_height_space],
        'gnss_receiver_center_xy_mm': [receiver_x, receiver_y],
        'gnss_receiver_roof_gap_mm': body_top-wall-receiver_top,
        'gnss_antenna_space_mm': [antenna_width_space, antenna_length_space, antenna_height_space],
        'gnss_antenna_center_xy_mm': [antenna_x, antenna_y],
        'gnss_antenna_inner_rear_copper_void_xy_mm': [antenna_void_x, antenna_void_y],
        'gnss_antenna_battery_projection_overlap_mm': battery_rf_overlap,
        'gnss_antenna_radio_performance_verified': False,
        'pcb_mm': [pcb_width, pcb_length, pcb_thickness],
        'side_wall_mm': side_wall, 'end_wall_mm': end_wall, 'nominal_pcb_edge_air_mm': board_gap,
        'width_over_key_mm': case_width+key_proud,
        'mount_holes_xy_mm': mounts,
        'mount_hole_diameter_mm': 2*pcb_hole_radius,
        'case_edge_bevel_mm': case_edge_bevel,
        'case_wall_target_mm': case_min_wall,
        'case_wall_samples': case_walls,
        'display_opening_mouth_mm': active_width-2*mask_overlap+2*display_bevel,
        'joint_wall_mm': joint_wall,
        'joint_lip_overlap_mm': joint_lip_overlap,
        'usb_port_radius_mm': usb_port_radius,
        'usb_body_space_mm': [usb_width, usb_depth, usb_height],
        'usb_port_center_below_pcb_mm': usb_nominal_height/2,
        'joint_gap_mm': joint_gap,
        'joint_seam_z_mm': [pcb_bottom-joint_depth, pcb_bottom-joint_depth+joint_gap],
        'screw_reference': {'size': screw_size, 'type': screw_type, 'length_mm': screw_length},
        'pilot_depth_mm': pilot_depth,
        'unintended_intersections': collisions,
        'battery_space_mm': [battery_width_space, battery_length_space, battery_height_space],
        'battery_body_mm': [battery_body_width, battery_body_length, battery_body_height],
        'battery_capacity_basis_mah': battery_capacity_mah,
        'battery_growth_allowance_is_assumed': True,
        'battery_to_separator_gap_mm': battery_air_gap,
        'display_standoff_mm': display_standoff,
        'display_rotation_deg': display_rotation,
        'display_active_center_xy_mm': [active_center.X, active_center.Y],
        'display_connector_center_xy_mm': [connector_center.X, connector_center.Y],
        'sd_side': 'front',
        'sd_socket_center_xy_mm': [sd_x, sd_y],
        'sd_card_center_xy_mm': [sd_x, sd_y+sd_card_offset_y],
        'sd_socket_height_space_mm': sd_height_space,
        'sd_card_bottom_space_mm': sd_card_bottom_space,
        'sd_card_seating_is_verified': False,
        'battery_connector_center_xy_mm': [battery_connector_x, battery_connector_y],
        'battery_mated_space_mm': [battery_connector_width, battery_connector_length,
                                   battery_connector_height],
        'battery_mated_to_reserve_mm': clearance(
            battery_space, pieces['battery_connector_space'])['clearance'],
        'battery_lead_to_usb_space_mm': clearance(lead_space, pieces['usb_c'])['clearance'],
        'battery_lead_connector_overlap_mm3': clearance(
            lead_space, pieces['battery_connector_space'])['intersection_volume'],
        'fpc_fold_radius_assumed_mm': fpc_fold_radius_assumed,
        'fpc_fold_is_verified': False,
        'nina_antenna_distance_mm': radio,
        'nina_antenna_target_mm': nina_rf_gap,
        'nina_clearance_pass': all(gap >= nina_rf_gap for gap in radio.values()),
        'notes': ['Case space checks. Check the fitted KiCad PCB separately with check_pcb_fit.',
                  'The GNSS receiver and chip antenna are inside the flat front case.',
                  'The MCU and SD socket are below the glass on the PCB front.',
                  'Panel V1/V2, the folded FPC, and exact connectors need a physical check.',
                  'Radio performance needs a test with the battery and case fitted.',
                  'The mated plug and wire bend need a sample check.'],
    }


def solid_volume(shape):
    """Measure all physical solids, including nested STEP assemblies."""
    return sum(s.volume for s in shape.solids()) if shape is not None else 0.0


def check_controls(front, pcb_items):
    switch, led = pcb_items['user_switch'], pcb_items['status_led']
    led_center = led.bounding_box().center()
    assert hypot(led_center.X-led_x, led_center.Y-led_y) < 0.10, 'LED off optical axis'
    # Use the lens, not its opaque package: include lens dimensions and the
    # specified case-to-PCB lateral assembly allowance in the clear light path.
    light_radius = hypot(1.2/2, 0.9/2)+button_yz_allowance
    assert light_radius <= led_radius
    light = bore(light_radius, led.bounding_box().max.Z, body_top+0.1, led_x, led_y)
    assert solid_volume(light & front) < 1e-6, 'Obstructed LED path'
    # The former roof slot and the wall below the small key window remain solid.
    roof = brick(7.0, 22.8, 6.0, 24.7, body_top-0.25, body_top)
    assert solid_volume(roof-front) < 1e-6, 'Former roof button is not closed'
    rail = button_bottom-key_clearance-pcb_bottom
    assert min(rail, body_top-case_edge_bevel-button_top-key_clearance) >= case_min_wall
    nose = pusher_nose()
    free_gap = nose.distance_to(switch)
    assert rest_gap-gap_allowance > 0 and abs(free_gap-rest_gap) <= gap_allowance, (
        'SW401 free gap out of range: '+str(free_gap))
    stroke = stop_stroke
    # The cushion is a separate part, not a second rigid printed protrusion.
    # These are required coupon properties, not measured material performance.
    required = rest_gap+gap_allowance+max(switch_travel)+tip_click_compression
    assert stroke-stop_allowance > required, 'Earliest stop can prevent latest click'
    takeup = stroke+stop_allowance-(rest_gap-gap_allowance)-min(switch_travel)
    tip_length = key_back-tip_x
    assert takeup < tip_length and key_end-button_y+key_clearance > tip_bulge_radius
    # For ideal parallel fixed-guided beams the stage translates; lateral
    # shortening ≈ 3 d²/(5 L). Do not infer as-built torsional stiffness.
    drift = 0.6*(stroke+stop_allowance)**2/leaf_length
    assert drift < key_clearance and drift < button_yz_allowance
    # Clip only the exposed actuator; retain the actual stationary housing
    # and solder anchors. Measure the STEP's outward face, not the center
    # of the entire part (nor its locating pegs beneath the board).
    switch = switch.solids()[0]  # one fused maker solid, inside the STEP compound
    face = max(switch.faces().filter_by(Axis.X), key=lambda f: f.center().X)
    center = face.center()
    assert hypot(center.Y-button_y, center.Z-button_z) < 0.10, 'SW401 off side axis'
    contact = bore(1.001, center.X-switch_exposure+0.02, center.X+0.20,
                   -center.Z, center.Y).rotate(Axis.Y, 90)
    moving = switch & contact
    assert solid_volume(moving) > 0, 'No SW401 actuator on pusher axis'
    fixed = switch.cut(moving)
    depressed = moving.moved(Location((-max(switch_travel), 0, 0)))
    fitted_x = moving.bounding_box().max.X
    assert abs(fitted_x-switch_face_x) <= gap_allowance, 'Wrong SW401 actuator face'
    gaps = []
    dx = fitted_x-max(switch_travel)-tip_x
    for dy in (-button_yz_allowance, button_yz_allowance):
        for dz in (-button_yz_allowance, button_yz_allowance):
            loaded = nose.moved(Location((dx, dy, dz)))
            assert loaded.distance_to(depressed) < 0.02, 'Striker misses depressed actuator'
            gaps.append(loaded.distance_to(fixed))
    assert min(gaps) > 0.05, 'Pressed pusher contacts stationary SW401 body'
    # Sweep the specified acceptance envelope, not an inferred material response.
    swollen = bore(tip_bulge_radius, fitted_x-max(switch_travel),
                   key_back, -button_z, button_y).rotate(Axis.Y, 90)
    for dy in (-button_yz_allowance, button_yz_allowance):
        for dz in (-button_yz_allowance, button_yz_allowance):
            assert swollen.moved(Location((0, dy, dz))).distance_to(fixed) > 0.05

    post = stop_post()
    pad = front & key_ear()
    assert abs(solid_volume(post & front)-post.volume) < 1e-5, 'Missing roof stop'
    assert pad.distance_to(post) > 0.5, 'Stop already engaged at rest'
    seated = pad.moved(Location((-stroke, 0, 0)))
    assert seated.distance_to(post) < 1e-5 and solid_volume(seated & post) < 1e-6, 'Stop misses pad'
    bearing = solid_volume(seated.moved(Location((-0.01, 0, 0))) & post)/0.01
    assert bearing > 0.95*ear_width*(leaf_top-ear_bottom), 'Stop lacks face contact'
    contact_strokes = [pad.distance_to(post.moved(Location((e, 0, 0))))
                       for e in (-stop_allowance, stop_allowance)]
    assert max(abs(s-stroke) for s in contact_strokes) <= stop_allowance+1e-6

    # Project the side control (slots, full inward motion and roof stop) and
    # front LED onto the same XY plane as the glass, boss and antenna void.
    z = body_top-wall
    extent = brick(leaf_in-stroke-stop_allowance, key_front, leaf_root-1.0,
                   key_end+key_clearance, z, z+1)
    projections = [extent, bore(led_radius, z, z+1, led_x, led_y)]
    p = post.bounding_box()
    projections.append(brick(p.min.X, p.max.X, p.min.Y, p.max.Y, z, z+1))
    void = brick(*antenna_void_x, *antenna_void_y, z, z+1)
    glass = block(display_width, display_length, 1, z=z).moved(display_frame)
    void_gap = min(p.distance_to(void) for p in projections)
    boss_gap = min(p.distance_to(bore(post_radius, z, z+1, x, y))
                   for p in projections for x, y in mounts)
    glass_gap = min(p.distance_to(glass) for p in projections)
    assert min(void_gap, boss_gap, glass_gap) > button_yz_allowance, (
        'Control projection too close to void/clamp/glass: '+str((void_gap, boss_gap, glass_gap)))
    pack_gap = min(button_bottom, button_z-tip_bulge_radius)-button_yz_allowance-battery_space_top
    assert pack_gap > pcb_thickness, 'Button could load the battery reserve'
    return {
        'switch_face_xyz_mm': [fitted_x, button_y, button_z], 'press_direction': '-X',
        'led_xy_mm': [led_x, led_y], 'full_depth_wall_below_slot_mm': rail,
        'led_hole_diameter_mm': 2*led_radius, 'fitted_free_gap_mm': free_gap,
        'accepted_free_gap_mm': [rest_gap-gap_allowance, rest_gap+gap_allowance],
        'finger_key_yz_mm': [key_length,key_height], 'key_proud_mm': key_proud,
        'key_window_clearance_mm': key_clearance, 'striker_length_mm': tip_length,
        'finger_stroke_at_stop_mm': stroke, 'stop_allowance_mm': stop_allowance,
        'earliest_latest_stop_mm': [min(contact_strokes), max(contact_strokes)],
        'latest_click_required_stroke_mm': required, 'max_cushion_compression_mm': takeup,
        'max_cushion_compressive_strain': takeup/tip_length,
        'max_loaded_cushion_diameter_mm': 2*tip_bulge_radius,
        'min_cushion_force_at_0p10_mm_N': switch_force_max,
        'leaf_length_thickness_spacing_mm': [leaf_length,leaf_thickness,leaf_separation],
        'estimated_leaf_peak_bending_strain': 3*leaf_thickness*(stroke+stop_allowance)/leaf_length**2,
        'estimated_leaf_lateral_drift_mm': drift,
        'allowed_tilt_deg': 3, 'max_differential_tip_motion_mm': 2*button_pusher_radius*tan(radians(3)),
        'fitted_pressed_nose_to_stationary_switch_mm': min(gaps),
        'cushion_force_bulge_and_tilt_verified': False,
        'stop_projected_contact_mm2': bearing, 'void_xy_gap_mm': void_gap,
        'boss_xy_gap_mm': boss_gap, 'glass_xy_gap_mm': glass_gap,
        'pressed_pack_reserve_gap_mm': pack_gap,
        'fatigue_force_and_as_built_tolerances_verified': False,
    }


def load_pcb_model():
    native = import_step(pcb_step_path)
    board = next(child for child in native.children if child.label == 'locus_PCB')
    bounds = board.bounding_box()
    assert abs(bounds.size.X-pcb_width) < 0.00001, 'PCB width changed'
    assert abs(bounds.size.Y-pcb_length) < 0.00001, 'PCB length changed'
    # KiCad exports the substrate and outer copper separately. Do not scale it.
    shift_z = (pcb_bottom+pcb_top)/2-bounds.center().Z
    aliases = {
        'locus_PCB': 'pcb',
        'locus_pad': 'pcb_copper',
        'MAX-form-factor': 'max_f10s',
        'GNSS-chip-antenna': 'gnss_antenna',
        'NINA-B306': 'nina_b306',
        '1051620001': 'sd_socket',
        'USB4105GFA-package': 'usb_c',
        'Hirose_FH12-24S-0_5SH_1x24-1MP_P0_50mm_Horizontal': 'display_connector',
        'JST_PH_S2B-PH-K_1x02_P2_00mm_Horizontal': 'battery_connector',
        'SKRTLAE010': 'user_switch',
        'LED_0603_1608Metric': 'status_led',
    }
    items = {}
    silk_parts = []
    for index, child in enumerate(tuple(native.children)):
        name = aliases.get(child.label, 'pcb_part_'+str(index)+'_'+child.label)
        # Detach before moving. Copying a child can copy the complete STEP tree.
        color = child.color
        child.parent = None
        child.color = color
        child.move(Location((0, 0, shift_z)))
        if child.label == 'locus_silkscreen':
            faces = child.faces()
            assert not child.solids() and faces and all(
                face.is_valid and face.area > 0 for face in faces), 'Invalid PCB silkscreen'
            silk_parts.append(child)
            continue
        solids = child.solids()
        assert solids and all(s.is_valid and s.volume > 0 for s in solids), name
        items[name] = child
    assert set(aliases.values()) <= items.keys(), 'A required PCB model is missing'
    assert len(items)-2 == pcb_fitted_model_count, 'PCB model count changed'
    assert len(silk_parts) == 2, 'Both PCB silkscreen layers are required'
    silkscreen = Compound(children=silk_parts)
    silkscreen.label = 'pcb_silkscreen'
    return items, silkscreen, {
        'source': pcb_step_path,
        'fitted_models': len(items)-2,
        'silkscreen_layers': len(silk_parts),
        'silkscreen_faces': len(silkscreen.faces()),
        'substrate_thickness_mm': bounds.size.Z,
        'z_shift_mm': shift_z,
        'scale': 1.0,
        'fit_checks': {},
        'fit_checks_complete': False,
        'fit_pass': False,
    }


def overlap_volume(name_a, a, name_b, b):
    bounds_a, bounds_b = fit_bounds[name_a], fit_bounds[name_b]
    if not all(a0 < b1-0.000001 and b0 < a1-0.000001
               for a0, a1, b0, b1 in zip(bounds_a.min, bounds_a.max, bounds_b.min, bounds_b.max)):
        return 0.0
    # A cheap outer box can prove separation from a hollow case. Avoid an
    # exact distance search over every face of a detailed module.
    if solid_volume(fit_boxes[name_a] & b) < 0.00000001:
        return 0.0
    return solid_volume(a & b)


def check_pcb_fit(target_names):
    """Check named targets in small batches, then export the complete report."""
    checks = report['native_pcb']['fit_checks']
    for target_name in target_names:
        hits = []
        if target_name == 'pcb_space':
            for name in ('pcb', 'pcb_copper'):
                part = pcb_items[name]
                outside = solid_volume(type(part)(part.wrapped) - Solid(pcb_space.wrapped))
                if outside > 0.0001:
                    hits.append({'part': name, 'outside_volume_mm3': outside})
        else:
            pairs = (itertools.combinations(pcb_fitted.items(), 2)
                     if target_name == 'pcb_part_pairs' else
                     ((item, (target_name, fit_targets[target_name])) for item in pcb_fitted.items()))
            for (name_a, a), (name_b, b) in pairs:
                if frozenset((name_a, name_b)) in fitted_contacts:
                    continue
                overlap = overlap_volume(name_a, a, name_b, b)
                if overlap > 0.0001:
                    hits.append({'parts': [name_a, name_b], 'volume_mm3': overlap,
                                 'part_center_mm': list(fit_bounds[name_a].center())})
        checks[target_name] = hits
        print('PCB_FIT '+target_name+' '+json.dumps(hits))
    required = set(fit_targets) | {'pcb_space', 'pcb_part_pairs'}
    complete = required <= checks.keys()
    report['native_pcb']['fit_checks_complete'] = complete
    report['native_pcb']['fit_pass'] = complete and not any(checks.values())
    return checks


rear, front, pcb_space = make_shells()
RigidJoint('pcb_seat', to_part=rear, joint_location=Location((0, 0, pcb_bottom)))
RigidJoint('rear_seat', to_part=pcb_space, joint_location=Location((0, 0, pcb_bottom)))
rear.joints['pcb_seat'].connect_to(pcb_space.joints['rear_seat'])
RigidJoint('front_seat', to_part=rear, joint_location=Location((0, 0, pcb_bottom)))
RigidJoint('rear_seat', to_part=front, joint_location=Location((0, 0, pcb_bottom)))
rear.joints['front_seat'].connect_to(front.joints['rear_seat'])
components = make_components(pcb_space)
report = check_model(rear, front, pcb_space, components)
pcb_items, pcb_silkscreen, report['native_pcb'] = load_pcb_model()
show(pcb_silkscreen, 'pcb_silkscreen')
# Fit checks use geometry only, without assembly parents or rigid joints.
pcb_fitted = {name: type(part)(part.wrapped) for name, part in pcb_items.items()
              if name not in ('pcb', 'pcb_copper')}
replaced_spaces = {'max_f10s', 'gnss_antenna', 'nina_b306', 'display_connector_space',
                   'sd_socket_space', 'usb_c', 'battery_connector_space'}
external_parts = {name: part for name, part in components.items() if name not in replaced_spaces}
major_parts = {'pcb', 'pcb_copper', 'max_f10s', 'gnss_antenna', 'nina_b306',
               'display_connector', 'sd_socket', 'usb_c', 'battery_connector',
               'status_led', 'user_switch'}
pcb_visual_parts = {name: part for name, part in pcb_items.items() if name in major_parts}
pcb_visual_parts['pcb_components'] = Compound(children=[
    copy(part) for name, part in pcb_items.items() if name not in major_parts])
pcb_assembly = Compound(children=[copy(part) for part in pcb_items.values()])
pcb_assembly.label = 'Locus fitted PCB'
show(pcb_assembly, 'pcb_assembly')
fit_targets = {'rear_case': rear, 'front_case': front, **external_parts,
               'battery_connector_space': components['battery_connector_space'],
               'battery_space': block(battery_width_space, battery_length_space, battery_height_space,
                                      0, battery_y, battery_bottom),
               'sd_service_space': block(12.6, 22, sd_height_space, sd_x, sd_y-8.5, pcb_top)}
# Unloaded motion envelope, including the registered, swollen cushion.
# Only the cushion may touch the moving switch actuator.
for name, x0, y0, y1, z0, z1 in (
        ('button_head_sweep', key_back, key_start, key_end, button_bottom, button_top),
        ('button_ear_sweep', leaf_in, key_start, key_start+ear_width, ear_bottom, leaf_top),
        ('button_leaf_sweep', leaf_in, leaf_root, key_start, leaf_bottom, leaf_top),
        ('button_nose_sweep', tip_x, button_y-tip_bulge_radius, button_y+tip_bulge_radius,
         button_z-tip_bulge_radius, button_z+tip_bulge_radius)):
    fit_targets[name] = brick(x0-stop_stroke-stop_allowance, key_front,
                              y0-button_yz_allowance, y1+button_yz_allowance,
                              z0-button_yz_allowance, z1+button_yz_allowance)
    assert fit_targets[name].bounding_box().min.Z > pcb_top, name+' reaches PCB plane'
report['case_controls'] = check_controls(front, pcb_items)
fit_targets = {name: Solid(part.wrapped) for name, part in fit_targets.items()}
fitted_contacts = {
    frozenset(('display_connector', 'display_fpc_space')),
    frozenset(('battery_connector', 'battery_connector_space')),
    frozenset(('sd_socket', 'sd_card')),
    frozenset(('sd_socket', 'sd_service_space')),
    frozenset(('user_switch', 'button_nose_sweep')),
}
fit_bounds = {name: part.bounding_box() for name, part in {**pcb_fitted, **fit_targets}.items()}
# The J101 pins pass through the PCB. Only its rear housing needs this reserve.
header = fit_bounds['battery_connector']
reserve = fit_bounds['battery_connector_space']
assert (reserve.min.X <= header.min.X and header.max.X+2 <= reserve.max.X and
        reserve.min.Y <= header.min.Y and header.max.Y <= reserve.max.Y and
        reserve.min.Z <= header.min.Z), 'J101 and the mated plug exceed the reserve'
fit_boxes = {name: block(bounds.size.X, bounds.size.Y, bounds.size.Z,
                         bounds.center().X, bounds.center().Y, bounds.min.Z)
             for name, bounds in fit_bounds.items()}
parts = {'rear_case': rear, 'front_case': front, **pcb_visual_parts, **external_parts}
for name, part in parts.items():
    part.label = name
    show(part, name)
active = block(active_width, active_length, 0.01, active_offset_x, 0, display_top).moved(display_frame)
show(active, 'display_active')
front_print = front.moved(Location((0, 0, body_top), (180, 0, 0)))
assert abs(front_print.bounding_box().min.Z) < 0.000001, 'Front print is not on Z zero'
show(front_print, 'front_print')
show(rear, 'rear_print')
result = Compound(children=[copy(part) for part in parts.values()])
result.label = 'Locus compact package'
show(result, 'assembly')
print('CHECK_REPORT '+json.dumps(report))


def export_preview(filename="model/build/preview.glb"):
    """Write the current package for the local web viewer."""
    colors = {
        'front_case': (0.66, 0.70, 0.74),
        'rear_case': (0.24, 0.28, 0.32),
        'pcb': (0.08, 0.42, 0.24),
        'display': (0.25, 0.28, 0.31),
        'display_fpc_space': (0.78, 0.49, 0.14),
        'sd_card': (0.13, 0.15, 0.17),
        'battery_pack': (0.77, 0.65, 0.31),
        'battery_lead_space': (0.78, 0.49, 0.14),
    }
    view_parts = []
    for name, part in parts.items():
        view_part = copy(part)
        view_part.label = name
        if name == 'pcb' or name not in pcb_visual_parts:
            view_part.color = Color(*colors.get(name, (0.68, 0.71, 0.74)))
        view_parts.append(view_part)
    # Ink faces are for the preview, not physical solids or fit checks.
    silk_view = copy(pcb_silkscreen)
    silk_view.color = Color(0.92, 0.92, 0.92)
    view_parts.append(silk_view)
    screen = copy(active)
    screen.label = 'display_active'
    screen.color = Color(0.91, 0.92, 0.89)
    view_parts.append(screen)
    package = Compound(children=view_parts)
    package.label = 'Locus'
    assert export_gltf(package, filename, binary=True, linear_deflection=0.08,
                       angular_deflection=0.15), 'Web preview export failed'
    print('Web preview: ' + filename)

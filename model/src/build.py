"""Locus 48 x 70 mm package model. Run with MCP execute_file.

The GNSS receiver and chip antenna are inside the flat front case.
The fitted PCB comes from KiCad STEP. Other spaces are not fit approval.
"""

from build123d import *
from bd_warehouse.fastener import CounterSunkScrew, ClearanceHole
from augura.wall_thickness import wall_thickness_at
from copy import copy
from math import pi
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

# User size target. The GNSS parts stay inside the main case.
case_width = 48.0
case_length = 70.0
case_radius = 6.0
wall = 1.6
board_gap = 0.3
pcb_thickness = 1.6
pcb_step_path = "pcb/build/locus-3d.step"
pcb_fitted_model_count = 87
front_above_display = 1.3
post_radius = 2.6
neck_radius = 1.6
pcb_hole_radius = 1.8
screw_clear_radius = 0.9
pilot_radius = 0.6
pilot_depth = 4.0
mounts = ((-18.5, 30.0), (18.5, 30.0), (-18.5, -30.5))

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
battery_connector_width = 9.0
battery_connector_length = 8.0
battery_connector_height = 6.0
battery_connector_x = -11.0
battery_connector_y = -29.0
battery_lead_width_space = 3.0
battery_lead_height_space = 2.0
battery_lead_side_x = -20.0
battery_lead_cross_right_x = 3.0
battery_lead_cross_depth = 3.0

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

pcb_width = case_width - 2 * (wall + board_gap)
pcb_length = case_length - 2 * (wall + board_gap)
pcb_radius = case_radius - wall - board_gap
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
    rear = cut_checked(rear, rounded_block(case_width-2*wall, case_length-2*wall,
                       case_radius-wall, wall, pcb_bottom+0.1), 'Rear cavity')
    front = rounded_block(case_width, case_length, case_radius, pcb_bottom, body_top)
    front = cut_checked(front, rounded_block(case_width-2*wall, case_length-2*wall,
                        case_radius-wall, pcb_bottom-0.1, body_top-wall), 'Front cavity')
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
    ring = cut_checked(ring, block(battery_connector_width+2, 3, 3, battery_connector_x,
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
    return rear, front, pcb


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
    lead_top = battery_y-battery_length_space/2
    lead_left = battery_lead_side_x-battery_lead_width_space/2
    side = block(battery_lead_width_space, battery_length_space, battery_lead_height_space,
                 battery_lead_side_x, battery_y)
    cross = block(battery_lead_cross_right_x-lead_left, battery_lead_cross_depth,
                  battery_lead_height_space, (lead_left+battery_lead_cross_right_x)/2,
                  lead_top-battery_lead_cross_depth/2)
    return fuse_checked(side, cross, 'Battery lead route space')


def make_components(pcb):
    pieces = {}

    def add(name, shape, x, y, z, frame=None):
        placement = Location((x, y, z))
        if frame is not None:
            placement = frame * placement
        pieces[name] = mount_component(pcb, name, shape, placement)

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
    add('battery_lead_space', battery_lead_route(), 0, 0, pcb_bottom-2.6)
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
        frozenset(('battery_lead_space', 'battery_connector_space')),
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
                  'Battery lead and connector spaces overlap on purpose.'],
    }


def solid_volume(shape):
    """Measure all physical solids, including nested STEP assemblies."""
    return sum(s.volume for s in shape.solids()) if shape is not None else 0.0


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
               'display_connector', 'sd_socket', 'usb_c', 'battery_connector'}
pcb_visual_parts = {name: part for name, part in pcb_items.items() if name in major_parts}
pcb_visual_parts['pcb_components'] = Compound(children=[
    copy(part) for name, part in pcb_items.items() if name not in major_parts])
pcb_assembly = Compound(children=[copy(part) for part in pcb_items.values()])
pcb_assembly.label = 'Locus fitted PCB'
show(pcb_assembly, 'pcb_assembly')
fit_targets = {'rear_case': rear, 'front_case': front, **external_parts,
               'battery_space': block(battery_width_space, battery_length_space, battery_height_space,
                                      0, battery_y, battery_bottom),
               'sd_service_space': block(12.6, 22, sd_height_space, sd_x, sd_y-8.5, pcb_top)}
fit_targets = {name: Solid(part.wrapped) for name, part in fit_targets.items()}
fitted_contacts = {
    frozenset(('display_connector', 'display_fpc_space')),
    frozenset(('battery_connector', 'battery_lead_space')),
    frozenset(('sd_socket', 'sd_card')),
    frozenset(('sd_socket', 'sd_service_space')),
}
fit_bounds = {name: part.bounding_box() for name, part in {**pcb_fitted, **fit_targets}.items()}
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
result.label = 'Locus 48 x 70 mm package'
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

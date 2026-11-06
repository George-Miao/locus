"""Selected package dimensions and derived stack heights, in millimetres."""

from dataclasses import dataclass
from math import sqrt
from typing import ClassVar


@dataclass(frozen=True)
class Parameters:
    width: float = 68.0
    corner: float = 8.8
    wall: float = 1.6
    case_chamfer: float = 1.0
    pcb_width: float = 64.8
    pcb_corner_radius: float = 7.2
    mount_hole_radius: float = 1.1
    mount_head_radius: float = 1.8
    mount_boss_radius: float = 2.4
    pcb_boss_clearance_radius: float = 2.5
    pcb_pillar_radius: float = 3.5
    mount_side_margin: float = 3.1
    mount_south_margin: float = 5.0
    mount_north_margin: float = 5.0
    self_tap_pilot_radius: float = 0.85
    self_tap_engagement: float = 6.0
    pcb_length: float = 164.895
    display_center_y: float = -19.6
    ground_south: float = 30.0
    pcb_thickness: float = 1.6
    battery_thickness: float = 7.3
    battery_cycled: float = 7.9
    battery_clearance: float = 0.2
    # The enclosure selects the 1.0 mm GDEY037T03 base panel. The 2.125 mm
    # FT21 assembly is a different mechanical option and is not modeled.
    display_thickness: float = 1.0
    display_thickness_max: float = 1.1
    panel_width: float = 53.0
    panel_length: float = 92.99
    active_width: float = 47.04
    active_length: float = 81.54
    active_center_offset_y: float = 2.745
    display_pocket_clearance: float = 0.2
    display_placer_wall: float = 0.6
    display_mask_clearance: float = 0.0
    display_mask_overlap: float = 0.2
    screen_border: float = 10.68
    cable_cover: float = 1.2
    cable_cover_clearance: float = 0.1
    usb_center_y: float = -50.0
    # GCT USB4110 drawing B4 sheet 1, mounted below the board. The four
    # shell tabs are wider than the 8.94 mm mating face.
    usb_face_width: float = 8.94
    usb_tab_width_max: float = 11.6
    usb_face_inset: float = 0.623
    usb_body_depth: float = 7.7
    usb_body_height: float = 3.26
    usb_height_tolerance: float = 0.3
    usb_peg_length_max: float = 1.57
    usb_relief_clearance: float = 0.2
    button_center_y: float = -46.5
    button_flex_length: float = 8.0
    button_flex_height: float = 2.7
    button_slot: float = 0.5
    button_travel: float = 0.4
    button_switch_gap: float = 0.2
    switch_x_min: float = -30.4
    switch_x_max: float = -27.5
    switch_face_width: float = 4.6
    switch_height: float = 2.6
    battery_pocket_clearance: float = 0.5
    battery_pocket_wall: float = 1.2
    battery_reserve_width: float = 60.8
    battery_reserve_length: float = 79.8
    battery_center_y: float = -17.2
    flex_radius: float = 1.4
    flex_length: float = 10.15
    flex_stiffener: float = 4.5
    connector_entry: float = 0.65
    connector_insertion: float = 4.4
    fpc_slot_corner_radius: float = 1.0
    gnss_height: float = 12.4
    gnss_clearance: float = 0.5
    gnss_reference_clearance: float = 5.2
    front_tht_clearance: float = 1.8
    front_tht_tail_max: float = 1.4
    front_tht_process_margin: float = 0.2
    front_tht_min_roof: float = 0.6

    # Reference, board-global X/Y, and the exact X/Y bounding envelope of the
    # exposed plated-hole land field. J2 and TH1 include their 90-degree board
    # rotation, so each field's long dimension is already along Y.
    front_tht_fields: ClassVar[
        tuple[tuple[str, float, float, float, float], ...]
    ] = (
        ("J6", 25.0, 16.75, 6.08, 2.27),
        ("J7", 0.0, 79.0, 24.56, 1.7),
        ("J2", -27.0, 14.7, 2.4, 5.4),
        ("TH1", -23.5, 13.8, 1.6, 3.6),
    )

    @property
    def screen_active_side_clearance(self):
        return (self.width - self.active_width) / 2

    def case_side_x(self, y):
        corner_offset = max(
            0.0, abs(y - self.center_y) - (self.length / 2 - self.corner)
        )
        return self.width / 2 - self.corner + sqrt(self.corner**2 - corner_offset**2)

    @property
    def usb_outer_x(self):
        half_face = self.usb_face_width / 2
        return min(
            self.case_side_x(self.usb_center_y - half_face),
            self.case_side_x(self.usb_center_y + half_face),
        )

    @property
    def usb_shell_face_x(self):
        return self.usb_outer_x - self.usb_face_inset

    @property
    def battery_bottom(self):
        return self.wall

    @property
    def battery_ceiling(self):
        return self.battery_bottom + self.battery_cycled + self.battery_clearance

    @property
    def component_bay_bottom(self):
        return self.battery_ceiling

    @property
    def case_south(self):
        # The south edge is the top border in the rendered exterior view.
        return (
            self.active_center_y
            - self.active_length / 2
            + self.display_mask_overlap
            - self.screen_border
        )

    @property
    def panel_north(self):
        return self.display_center_y + self.panel_length / 2

    @property
    def active_center_y(self):
        return self.display_center_y + self.active_center_offset_y

    @property
    def pcb_south(self):
        return self.case_south + self.wall

    @property
    def pcb_north(self):
        return self.pcb_south + self.pcb_length

    @property
    def case_north(self):
        return self.pcb_north + self.wall

    @property
    def length(self):
        return self.case_north - self.case_south

    @property
    def center_y(self):
        return (self.case_south + self.case_north) / 2

    @property
    def screen_to_pcb_north(self):
        return self.pcb_north - self.panel_north

    @property
    def pcb_center_y(self):
        return (self.pcb_south + self.pcb_north) / 2

    @property
    def pcb_hole_positions(self):
        """Mechanical hole coordinates centered on the proposed PCB outline."""
        x = self.pcb_width / 2 - self.mount_side_margin
        south = -self.pcb_length / 2 + self.mount_south_margin
        north = self.pcb_length / 2 - self.mount_north_margin
        return ((-x, south), (x, south), (-x, north), (x, north))

    def pcb_to_model(self, x, y):
        """Translate a board-local coordinate into the enclosure coordinates."""
        return x, y + self.pcb_center_y

    @property
    def mount_positions(self):
        return tuple(self.pcb_to_model(x, y) for x, y in self.pcb_hole_positions)

    @property
    def ground_north(self):
        # Stop before the enlarged north boss-clearance holes and board corner.
        return (
            self.pcb_north
            - self.mount_north_margin
            - self.pcb_boss_clearance_radius
            - 0.1
        )

    @property
    def ground_length(self):
        return self.ground_north - self.ground_south

    @property
    def pcb_bottom(self):
        # The compact layout uses the requested 0.5 mm rear assembly gap.
        return self.wall + self.gnss_clearance + self.gnss_height

    @property
    def pcb_top(self):
        return self.pcb_bottom + self.pcb_thickness

    @property
    def panel_bottom(self):
        return self.pcb_top

    @property
    def body_top(self):
        return (
            self.panel_bottom
            + self.display_thickness_max
            + self.cable_cover_clearance
            + self.cable_cover
        )

    @property
    def display_mask_bottom(self):
        return (
            self.panel_bottom + self.display_thickness_max + self.display_mask_clearance
        )

    @property
    def display_mask_thickness(self):
        return self.body_top - self.display_mask_bottom

    @property
    def seam(self):
        return self.pcb_bottom + 0.1

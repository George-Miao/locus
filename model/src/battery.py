"""Pouch and its full cycling reserve."""

from shapes import block


def add_battery(m):
    p = m.parameters
    m.add(
        "battery",
        block(
            -29.75,
            29.75,
            -56.45,
            22.05,
            p.battery_bottom,
            p.battery_bottom + p.battery_thickness,
        ),
        "#b7a269",
    )
    half_width = p.battery_reserve_width / 2
    half_length = p.battery_reserve_length / 2
    m.probes["battery cycle reserve"] = block(
        -half_width,
        half_width,
        p.battery_center_y - half_length,
        p.battery_center_y + half_length,
        p.battery_bottom,
        p.battery_ceiling,
    )

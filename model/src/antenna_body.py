"""Nominal KYOCERA AVX 9002137 body for the PCB view.

Source: https://datasheets.kyocera-avx.com/9002137.pdf
The model is a simple body envelope, not a maker STEP or a terminal model.
The maximum-size reserve is separate in build.py. Use build123d MCP.
"""
from build123d import Align, Box, Color

antenna_body = Box(1.00, 0.55, 0.40, align=(Align.CENTER, Align.CENTER, Align.MIN))
antenna_body.label = '9002137 nominal body envelope'
antenna_body.color = Color(0.82, 0.80, 0.73)
show(antenna_body, 'antenna_body')
print(measure(antenna_body))
result = antenna_body

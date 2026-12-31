<img src="../asset/logo.svg" alt="Locus" width="280">

A compact dual-band GNSS logger with MAX-F10S, a 9002137 chip antenna,
and a 1.54 inch e-paper display. The flat case is 47.4 x 69.8 x 16.1 mm.
The PCB uses native KiCad files.

Run `nix develop` at the monorepo root, then `cd locus-go` before following
the hardware instructions. KiCad and its MCP server are included on Linux.

- [Design and limits](DESIGN.md)
- [JLC order for self-assembly](DESIGN.md#jlc-order-for-self-assembly)
- [KiCad source](pcb/kicad/)
- [Case model, print files and web preview](model/README.md)
- [Circuit and part research](pcb/research/)

The design still needs physical tests. Clean CAD, ERC and DRC results are not production approval.

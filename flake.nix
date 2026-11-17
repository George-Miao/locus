{
  description = "Locus development shell";

  inputs = {
    nixpkgs.url = "nixpkgs";
    flake-utils.url = "github:numtide/flake-utils";
    flakes = {
      url = "github:George-Miao/flakes";
      inputs.nixpkgs.follows = "nixpkgs";
    };
    rust-overlay = {
      url = "github:oxalica/rust-overlay";
      inputs.nixpkgs.follows = "nixpkgs";
    };
    uf2 = {
      url = "github:microsoft/uf2";
      flake = false;
    };
  };

  outputs =
    {
      nixpkgs,
      flake-utils,
      flakes,
      rust-overlay,
      uf2,
      ...
    }:
    flake-utils.lib.eachSystem
      [
        "aarch64-darwin"
        "aarch64-linux"
        "x86_64-linux"
      ]
      (
        system:
        let
          pkgs = import nixpkgs {
            inherit system;
            overlays = [ rust-overlay.overlays.default ];
          };
          rustToolchain = pkgs.rust-bin.stable.latest.minimal.override {
            extensions = [
              "clippy"
              "llvm-tools-preview"
              "rust-analyzer"
              "rust-src"
              "rustfmt"
            ];
            targets = [
              "x86_64-unknown-linux-gnu"
              "thumbv7em-none-eabihf"
            ];
          };
          uf2conv = pkgs.writeShellApplication {
            name = "uf2conv";
            text = ''
              exec ${pkgs.python3}/bin/python3 ${uf2}/utils/uf2conv.py "$@"
            '';
          };
          cadPython = pkgs.python314;
          cadLibraries = with pkgs; [
            stdenv.cc.cc.lib
            expat
            libGL
            libX11
            zlib
          ];
          kicadMcpServer = flakes.packages.${system}.kicad-mcp;
          kicadMcp = pkgs.writeShellApplication {
            name = "locus-kicad-mcp";
            runtimeInputs = [ pkgs.coreutils ];
            text = ''
              if [[ ! -d pcb/kicad || ! -f .mcp.json ]]; then
                printf '%s\n' "Run this command from the Locus project root." >&2
                exit 1
              fi
              project_root="$PWD"
              state="$project_root/pcb/build/mcp"
              mkdir -p "$state/home" "$state/config" "$state/cache" "$state/data"
              export HOME="$state/home"
              export XDG_CONFIG_HOME="$state/config"
              export XDG_CACHE_HOME="$state/cache"
              export XDG_DATA_HOME="$state/data"
              unset PYTHONPATH LD_LIBRARY_PATH
              export KICAD_BACKEND="swig"
              export KICAD_AUTO_LAUNCH="false"
              exec ${kicadMcpServer}/bin/kicad-mcp "$@"
            '';
          };

        in
        {
          devShells.default = pkgs.mkShell {
            packages =
              with pkgs;
              [
                rustToolchain
                cadPython
                uf2conv
                cargo-binutils
                uv
                ty
                cargo-generate
                flip-link
                probe-rs-tools
                tio
              ]
              ++ lib.optionals stdenv.hostPlatform.isLinux [ kicadMcp ];

            nativeBuildInputs = with pkgs; [
              pkg-config
            ];

            UV_PYTHON = "${cadPython}/bin/python3";
            UV_PYTHON_DOWNLOADS = "never";
            MPLBACKEND = "Agg";

            # The OpenCascade wheels retain these system-library dependencies.
            LD_LIBRARY_PATH = pkgs.lib.optionalString pkgs.stdenv.isLinux (
              pkgs.lib.makeLibraryPath cadLibraries
            );

            buildInputs =
              with pkgs;
              lib.optionals stdenv.isLinux [
                udev
              ];
          };
        }
      );
}

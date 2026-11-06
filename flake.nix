{
  description = "Locus development shell";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    flake-utils.url = "github:numtide/flake-utils";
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

        in
        {
          devShells.default = pkgs.mkShell {
            packages = with pkgs; [
              bun
              rustToolchain
              nodejs
              cadPython
              pnpm
              uf2conv
              cargo-binutils
              uv
              ty
              cargo-generate
              flip-link
              probe-rs-tools
              tio
            ];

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

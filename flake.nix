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

        in
        {
          devShells.default = pkgs.mkShell {
            packages = with pkgs; [
              bun
              rustToolchain
              nodejs
              pnpm
              uf2conv
              cargo-binutils
              cargo-generate
              flip-link
              probe-rs-tools
              tio
            ];

            nativeBuildInputs = with pkgs; [
              pkg-config
            ];

            buildInputs =
              with pkgs;
              lib.optionals stdenv.isLinux [
                udev
              ];
          };
        }
      );
}

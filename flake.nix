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
          # tscircuit is not in nixpkgs. pnpm fetches this pinned CLI into its
          # user cache on first use.
          tscircuitVersion = "0.0.2465";
          tsci = pkgs.writeShellApplication {
            name = "tsci";
            runtimeInputs = with pkgs; [
              nodejs
              pnpm
            ];
            text = ''
              exec pnpm --silent dlx "tscircuit@${tscircuitVersion}" "$@"
            '';
          };
          tscircuitCli = pkgs.symlinkJoin {
            name = "tscircuit-${tscircuitVersion}";
            paths = [ tsci ];
            postBuild = ''
              ln -s tsci "$out/bin/tscircuit"
            '';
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
              tscircuitCli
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

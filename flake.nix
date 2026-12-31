{
  description = "Locus development environment";
  inputs.nixpkgs.url = "github:NixOS/nixpkgs/0e38b80e89954d74990f056730ca713b6d95cdd6";
  inputs.devshell = {
    url = "github:numtide/devshell";
    inputs.nixpkgs.follows = "nixpkgs";
  };
  inputs.rust-overlay = {
    url = "github:oxalica/rust-overlay";
    inputs.nixpkgs.follows = "nixpkgs";
  };
  inputs.flakes = {
    url = "github:George-Miao/flakes/0fc0c1555c02b9635c010f73af9e03d0d3a2f13a";
    inputs.nixpkgs.follows = "nixpkgs";
  };
  inputs.uf2 = {
    url = "github:microsoft/uf2/90e9741f217f5a40c98ba74d663e408041037578";
    flake = false;
  };

  outputs =
    {
      nixpkgs,
      devshell,
      rust-overlay,
      flakes,
      uf2,
      ...
    }:
    {
      devShells = nixpkgs.lib.genAttrs [ "x86_64-linux" "aarch64-linux" "aarch64-darwin" ] (
        system:
        let
          pkgs = import nixpkgs {
            inherit system;
            overlays = [
              devshell.overlays.default
              rust-overlay.overlays.default
            ];
            config.allowUnfree = true;
            config.android_sdk.accept_license = true;
          };
          inherit (pkgs) lib;
          linux = pkgs.stdenv.hostPlatform.isLinux;
          androidHost = system != "aarch64-linux";
          rust = pkgs.rust-bin.selectLatestNightlyWith (
            toolchain:
            toolchain.minimal.override {
              extensions = [
                "clippy"
                "llvm-tools-preview"
                "rust-src"
                "rustfmt"
                "rust-analyzer"
              ];
              targets = [
                "thumbv7em-none-eabihf"
                "x86_64-unknown-linux-gnu"
              ]
              ++ lib.optionals androidHost [
                "aarch64-linux-android"
                "x86_64-linux-android"
              ];
            }
          );
          postgres = pkgs.postgresql_19.withPackages (ext: [
            (ext.postgis.overrideAttrs (old: {
              version = "3.7.1";
              buildInputs = old.buildInputs ++ [ pkgs.gmp ];
              preCheck = old.preCheck + ''
                patchShebangs --build utils/postgis_restore.pl
              '';
              src = pkgs.fetchurl {
                url = "https://download.osgeo.org/postgis/source/postgis-3.7.1.tar.gz";
                hash = "sha256-Lqaod5ObnJ3KrWQNWI9H4+aRtl3yFZv+pV1ckQohOq0=";
              };
            }))
          ]);
          # Only the OpenCascade wheels need these libraries, not the Android emulator.
          cadLibraries = lib.makeLibraryPath (
            with pkgs;
            [
              stdenv.cc.cc.lib
              expat
              libGL
              libX11
              zlib
            ]
          );
          cadUv =
            if linux then
              pkgs.symlinkJoin {
                name = "uv-cad";
                paths = [ pkgs.uv ];
                nativeBuildInputs = [ pkgs.makeWrapper ];
                postBuild = ''
                  wrapProgram "$out/bin/uv" --prefix LD_LIBRARY_PATH : ${cadLibraries}
                '';
              }
            else
              pkgs.uv;
          hardwareCommands = [
            {
              name = "uf2conv";
              help = "Convert firmware images to and from UF2";
              command = ''
                exec ${pkgs.python314}/bin/python3 ${uf2}/utils/uf2conv.py "$@"
              '';
            }
          ]
          ++ lib.optionals linux [
            {
              name = "locus-kicad-mcp";
              help = "Start the KiCad MCP server for Locus Go";
              command = ''
                cd "$PRJ_ROOT/locus-go"
                state="$PWD/pcb/build/mcp"
                mkdir -p "$state"/{home,config,cache,data}
                export HOME="$state/home"
                export XDG_CONFIG_HOME="$state/config"
                export XDG_CACHE_HOME="$state/cache"
                export XDG_DATA_HOME="$state/data"
                unset PYTHONPATH LD_LIBRARY_PATH
                export KICAD_BACKEND=swig KICAD_AUTO_LAUNCH=false
                exec ${lib.getExe flakes.packages.${system}.kicad-mcp} "$@"
              '';
            }
          ];
          platform = "37.2";
          image = "google_apis_ps16k";
          abi = if pkgs.stdenv.hostPlatform.isAarch64 then "arm64-v8a" else "x86_64";
          android = pkgs.androidenv.composeAndroidPackages {
            platformVersions = [ platform ];
            buildToolsVersions = [ "37.0.0" ];
            includeEmulator = true;
            includeSystemImages = true;
            systemImageTypes = [ image ];
            abiVersions = [ abi ];
            includeNDK = true;
          };
          sdk = "${android.androidsdk}/libexec/android-sdk";
        in
        {
          default = pkgs.devshell.mkShell {
            devshell.name = "locus";
            devshell.packages =
              with pkgs;
              [
                rust
                stdenv.cc
                pkg-config
                postgres
                gh
                python314
                cadUv
                ty
                cargo-binutils
                cargo-generate
                flip-link
                probe-rs-tools
                tio
              ]
              ++ lib.optionals linux [
                kicad
                udev
              ]
              ++ lib.optionals androidHost [
                jdk17
                gradle_9
                android.androidsdk
                cargo-ndk
                uniffi-bindgen
              ];
            env = lib.mapAttrsToList (name: value: { inherit name value; }) (
              {
                UV_PYTHON = "${pkgs.python314}/bin/python3";
                UV_PYTHON_DOWNLOADS = "never";
                MPLBACKEND = "Agg";
              }
              // lib.optionalAttrs linux {
                PKG_CONFIG_PATH = "${pkgs.udev.dev}/lib/pkgconfig";
              }
              // lib.optionalAttrs androidHost {
                JAVA_HOME = pkgs.jdk17.home;
                ANDROID_HOME = sdk;
                ANDROID_SDK_ROOT = sdk;
                ANDROID_NDK_HOME = "${sdk}/ndk/${android.ndk-bundle.version}";
                GRADLE_OPTS = "-Dorg.gradle.project.android.aapt2FromMavenOverride=${sdk}/build-tools/37.0.0/aapt2";
              }
            );
            commands =
              hardwareCommands
              ++ lib.optionals androidHost [
                {
                  name = "locus-emulator";
                  help = "Boot the virtual phone and run Locus (host graphics; override with -gpu MODE)";
                  command = ''
                    avd=locus-${platform}
                    if ! emulator -list-avds | grep -Fxq "$avd"; then
                      # The nixpkgs avdmanager wrapper prepends its own SDK root.
                      env -u ANDROID_HOME -u ANDROID_SDK_ROOT avdmanager create avd \
                        --name "$avd" --device pixel_6 \
                        --package 'system-images;android-${platform};${image};${abi}' <<< no
                    fi
                    port=5574
                    gpu=(-gpu host)
                    args=()
                    while (( $# )); do
                      case "$1" in
                        -port) port="''${2:?Missing emulator port}"; shift ;;
                        -gpu|-gpu=*) gpu=(); args+=("$1") ;;
                        -help*|-version) exec emulator "$@" ;;
                        *) args+=("$1") ;;
                      esac
                      shift
                    done

                    export ANDROID_SERIAL="emulator-$port"
                    if adb devices | grep -q "^$ANDROID_SERIAL[[:space:]]"; then
                      echo "$ANDROID_SERIAL is already running. Use locus-run or choose another -port." >&2
                      exit 1
                    fi

                    emulator -avd "$avd" -no-metrics -port "$port" "''${gpu[@]}" "''${args[@]}" &
                    phone=$!
                    adb wait-for-device &
                    ready=$!
                    trap 'kill "$phone" "$ready" 2>/dev/null || true' EXIT
                    wait -n -p finished "$phone" "$ready"
                    if [[ "$finished" == "$phone" ]]; then exit 0; fi
                    trap 'kill "$phone" 2>/dev/null || true' EXIT
                    # adb connects before PackageManager. Quick Boot may already be past this event.
                    adb shell 'if [ "$(getprop sys.boot_completed)" != 1 ]; then
                      timeout 180 logcat -b events -m 1 -s boot_progress_enable_screen:I
                    fi'
                    adb shell cmd uimode night no
                    if command -v bg-run >/dev/null; then
                      bg-run locus-run
                    else
                      locus-run
                    fi
                    wait "$phone"
                  '';
                }
                {
                  name = "locus-run";
                  help = "Build, install and launch the debug app on the selected adb device";
                  command = ''
                    ANDROID_SERIAL=$(adb get-serialno)
                    export ANDROID_SERIAL
                    cd "$PRJ_ROOT/client/android"
                    gradle :app:assembleDebug "$@"
                    adb install -r app/build/outputs/apk/debug/app-debug.apk
                    exec adb shell am start -W -n dev.miao.locus/.MainActivity
                  '';
                }
                {
                  name = "locus-log";
                  help = "Stream logs for the running Locus app";
                  command = ''
                    if ! pid=$(adb shell pidof -s dev.miao.locus); then
                      echo "Start the app with locus-run first." >&2
                      exit 1
                    fi
                    exec adb logcat --pid="$pid" "$@"
                  '';
                }
              ];
          };
        }
      );
    };
}

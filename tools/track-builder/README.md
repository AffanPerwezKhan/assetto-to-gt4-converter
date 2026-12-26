# The finished-track builder

`src/builder.js` holds GT4 Revisited's own course code compiled to WebAssembly, so that a downloaded track is already built and starts quickly in the game. You do not need any of this to change the converter itself.

- `build.cpp`, `glue.cpp`: the small part written for this project
- `inc/shim.h`: stands in for what a web page does not have
- `sources.txt`: the files of GT4 Revisited that go in

It was compiled with Zig's C++ (`python3 -m ziglang c++ -target wasm32-wasi`), C++20, `-O3 -msimd128 -fexceptions -DXXH_VECTOR=0 -Iinc -include inc/shim.h`, with the include folders of GT4 Revisited (`src`, `engine/gt3r/src`), SDL3's headers and zlib's headers, and linked with `-mexec-model=reactor -Wl,--gc-sections -Wl,-z,stack-size=4194304 -Wl,--max-memory=4294901760`. There is no one-step script for it yet.

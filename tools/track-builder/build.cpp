#include "gt4r/formats/course/course_glb.h"
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <exception>
#include <vector>
using gt3r::Bytes; using gt3r::ByteSpan; using gt3r::u8;
static gt4r::course::CourseGlbFiles out;
extern "C" {
__attribute__((export_name("take"))) u8* take(size_t n) { return (u8*)malloc(n); }
__attribute__((export_name("make"))) int make(const u8* p, size_t n) { out = gt4r::course::import_course_glb_files(ByteSpan(p, n), std::nullopt); return 1; }
__attribute__((export_name("course"))) const u8* course() { return out.course.data(); }
__attribute__((export_name("course_size"))) size_t course_size() { return out.course.size(); }
__attribute__((export_name("drivers"))) const u8* drivers() { return out.drivers ? out.drivers->data() : nullptr; }
__attribute__((export_name("drivers_size"))) size_t drivers_size() { return out.drivers ? out.drivers->size() : 0; }
}
#ifndef __wasm__
#include <fstream>
#include <iterator>
#include <chrono>
int main(int c, char** v) { std::ifstream f(v[1], std::ios::binary); Bytes b((std::istreambuf_iterator<char>(f)), {}); auto t = std::chrono::steady_clock::now(); try { make(b.data(), b.size()); } catch (std::exception& e) { puts(e.what()); return 1; } printf("%.2f s, course %zu drivers %zu\n", std::chrono::duration<double>(std::chrono::steady_clock::now() - t).count(), course_size(), drivers_size()); std::ofstream(v[2], std::ios::binary).write((char*)course(), course_size()); std::ofstream(std::string(v[2]) + ".ad", std::ios::binary).write((char*)drivers(), drivers_size()); }
#endif

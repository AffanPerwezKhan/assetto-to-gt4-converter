#include "gt4r/formats/course/course_glb.h"
#include "gt4r/formats/model/mdls.h"
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <exception>
#include <memory>
#include <vector>
#include <unordered_map>
using gt3r::Bytes; using gt3r::ByteSpan; using gt3r::u8;
static gt4r::course::CourseGlbFiles out;
extern "C" {
__attribute__((export_name("take"))) u8* take(size_t n) { return (u8*)malloc(n); }
__attribute__((export_name("make"))) int make(const u8* p, size_t n) { out = gt4r::course::import_course_glb_files(ByteSpan(p, n), std::nullopt); return 1; }
__attribute__((export_name("course"))) const u8* course() { return out.course.data(); }
__attribute__((export_name("course_size"))) size_t course_size() { return out.course.size(); }
__attribute__((export_name("drivers"))) const u8* drivers() { return out.drivers ? out.drivers->data() : nullptr; }
__attribute__((export_name("drivers_size"))) size_t drivers_size() { return out.drivers ? out.drivers->size() : 0; }
// A finished course read back: read() takes a set of models as the course file holds it, pictures() its pictures, piece(i) one model.
static std::unique_ptr<gt4r::mdls::Converted> set; static Bytes back; static size_t models;
static void put(const void* p, size_t n) { const size_t o = back.size(); back.resize(o + n); if (n) memcpy(back.data() + o, p, n); }
static void word(gt3r::u32 v) { put(&v, 4); }
static gt3r::scene::Model part(int i) { gt3r::gtm1::Options o; o.alpha_test = true; o.node = i; return set->build(o, "w"); }
__attribute__((export_name("read"))) size_t read(u8* p, size_t n, float scale) { ByteSpan d(p, n); models = gt4r::mdls::read_header(d).models; gt4r::mdls::Scene s; s.color_scale = scale; set = std::make_unique<gt4r::mdls::Converted>(d, s); free(p); return models; }
// (each model names only the pictures it uses, by its own numbers: they are gathered here by what is in them)
static std::vector<gt3r::scene::Texture> seen; static std::unordered_multimap<gt3r::u64, int> bysum;
static int number(const gt3r::scene::Texture& t) { const u8* d = (const u8*)t.rgba.data(); const size_t n = size_t(t.width) * t.height * 4; gt3r::u64 h = t.width * 65537ull + t.height; for (size_t i = 0; i + 8 <= n; i += 8) { gt3r::u64 w; memcpy(&w, d + i, 8); h = (h ^ w) * 0x9E3779B97F4A7C15ull; h ^= h >> 29; } auto r = bysum.equal_range(h); for (auto i = r.first; i != r.second; ++i) { auto& q = seen[size_t(i->second)]; if (q.width == t.width && q.height == t.height && !memcmp(q.rgba.data(), d, n)) return i->second; } seen.push_back(t); bysum.emplace(h, int(seen.size()) - 1); return int(seen.size()) - 1; }
__attribute__((export_name("pictures"))) void pictures() { back.clear(); word(gt3r::u32(seen.size())); for (const auto& t : seen) { word(t.width), word(t.height); put(t.rgba.data(), size_t(t.width) * t.height * 4); } }
__attribute__((export_name("piece"))) void piece(int i) { back.clear(); auto m = part(i); std::vector<int> num(m.textures.size(), -1); gt3r::u32 n = 0; for (auto& h : m.meshes) n += gt3r::u32(h.primitives.size()); word(n); std::vector<gt3r::s32> at; for (auto& h : m.meshes) for (auto& p : h.primitives) { at.assign(h.vertices.size(), -1); std::vector<gt3r::u32> used, idx; for (gt3r::u32 k = 0; k < p.index_count; k++) { const gt3r::u32 v = h.indices[p.first_index + k]; if (at[v] < 0) at[v] = gt3r::s32(used.size()), used.push_back(v); idx.push_back(gt3r::u32(at[v])); }
  int tex = -1; if (p.texture >= 0) { int& k = num[size_t(p.texture)]; if (k < 0) k = number(m.textures[size_t(p.texture)]); tex = k; }
  word(gt3r::u32(tex)), word(p.flags), word(gt3r::u32(used.size())), word(gt3r::u32(idx.size())); for (auto v : used) { auto& q = h.vertices[v]; put(q.pos, 12), put(q.uv, 8), put(&q.color, 4); } put(idx.data(), idx.size() * 4); } }
__attribute__((export_name("back"))) const u8* back_at() { return back.data(); }
__attribute__((export_name("back_size"))) size_t back_size() { return back.size(); }
}
#ifndef __wasm__
#include <fstream>
#include <iterator>
#include <chrono>
int main(int c, char** v) { std::ifstream f(v[1], std::ios::binary); Bytes b((std::istreambuf_iterator<char>(f)), {}); auto t = std::chrono::steady_clock::now(); try { make(b.data(), b.size()); } catch (std::exception& e) { puts(e.what()); return 1; } printf("%.2f s, course %zu drivers %zu\n", std::chrono::duration<double>(std::chrono::steady_clock::now() - t).count(), course_size(), drivers_size()); std::ofstream(v[2], std::ios::binary).write((char*)course(), course_size()); std::ofstream(std::string(v[2]) + ".ad", std::ios::binary).write((char*)drivers(), drivers_size()); }
#endif

#include <cstdlib>
#include <cstdio>
#include <exception>
#include <typeinfo>
#include <cstring>
#include <stdexcept>
// A failure ends the build: its words go to the page, nothing is unwound.
extern "C" __attribute__((import_module("page"), import_name("fail"))) void page_fail(const char*, size_t);
extern "C" { void* __cxa_allocate_exception(size_t n) noexcept { return malloc(n + 64); } void __cxa_free_exception(void*) noexcept {}
void __cxa_throw(void* e, void*, void (*)(void*)) { const char* w = static_cast<std::exception*>(e)->what(); page_fail(w, strlen(w)); __builtin_trap(); }
void __cxa_rethrow() { __builtin_trap(); } void* __cxa_begin_catch(void* p) noexcept { return p; } void __cxa_end_catch() {} void* __cxa_get_exception_ptr(void* p) noexcept { return p; }
void* SDL_LoadFile(const char*, unsigned long*) { return 0; } void SDL_LogMessage(int, int, const char*, ...) {} void SDL_free(void*) {} }
#include "base/app_identity.h"
namespace gt3r { const AppIdentity& app_identity() { static AppIdentity a{}; return a; } }

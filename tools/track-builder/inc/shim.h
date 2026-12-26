#pragma once
// one thread only
#include <mutex>
#include <thread>
#include <atomic>
#include <chrono>
#include <functional>
#include <memory>
namespace std {
struct mutex { void lock() {} void unlock() {} bool try_lock() { return true; } };
struct recursive_mutex : mutex {}; struct shared_mutex : mutex { void lock_shared() {} void unlock_shared() {} };
struct condition_variable { void notify_one() {} void notify_all() {} template <class L> void wait(L&) {} template <class L, class P> void wait(L&, P) {} };
struct thread { struct id { bool operator==(const id&) const = default; }; thread() = default; template <class F, class... A> explicit thread(F&& f, A&&... a) { f(a...); } void join() {} void detach() {} bool joinable() const { return false; } static unsigned hardware_concurrency() { return 1; } id get_id() const { return {}; } };
namespace this_thread { inline thread::id get_id() { return {}; } template <class D> void sleep_for(D) {} }
}

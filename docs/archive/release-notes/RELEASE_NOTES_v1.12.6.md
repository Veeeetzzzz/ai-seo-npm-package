# Release Notes - v1.12.6

**Release Date:** February 2, 2026  
**Type:** Patch Release (Stability & Runtime Guards)  
**Breaking Changes:** None ✅

---

## 🧯 Stability & Runtime Hardening

This patch focuses on stability under heavy or long-running workloads, with protections against overlapping background tasks, queue overload, and stuck async work.

### Autonomous Schema Manager (Interval Safety)
- Added in-flight guards to prevent overlapping interval runs
- Wrapped interval tasks in try/catch to prevent crashes from async errors
- Reset interval state on stop

### Rate Limiter Queue Safety
- Added max queue size enforcement with explicit rejection when full
- Added per-item execution timeout to prevent hangs
- Ensured queue processing always resets `_processing` via `finally`
- Added timeout/rejection stats for visibility

### Batch URL Processing Resilience
- Switched to `Promise.allSettled()` handling for batches
- Ensures mixed failures never stall the entire batch

### Cache File IO Guard
- File cache initialization now guarded with try/catch
- Emits a warning when cache directory cannot be created

### CLI Crash Guards
- Added `unhandledRejection` and `uncaughtException` handlers
- Ensures fatal errors exit with a non-zero status

---

## ✅ Tests Updated

- Added rate limiter tests for queue full and execution timeout
- Added batch processing test for synchronous failures
- Added autonomous manager test for interval overlap prevention

---

## 🎯 Compatibility

- ✅ Fully backward compatible
- ✅ No API changes required
- ✅ Default behavior preserved unless safeguards trigger

---

## 🚀 Upgrade Guide

From v1.12.5 to v1.12.6:

```bash
npm install ai-seo@1.12.6
```

---

## 📝 Files Changed

### Source
- `index.js` - Interval guardrails for autonomous manager
- `src/rate-limiter.js` - Queue size/timeout protections
- `src/url-generator.js` - Batch resilience with `allSettled`
- `src/cache-manager.js` - Safe file cache init
- `cli/index.js` - Process-level fatal error handlers

### Tests
- `test/rate-limiter.test.js`
- `test/batch-processing.test.js`
- `test/v19-features.test.js`

### Documentation
- `RELEASE_NOTES_v1.12.6.md` - This file

---

## 📋 Summary

v1.12.6 strengthens runtime stability by adding safeguards against overlapping background tasks, queue overload, and stuck async work, while maintaining full backward compatibility.

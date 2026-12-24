# Performance profiling fallback checklist

Use this only when the live `rbx-perf-profiling` guide cannot be retrieved.

## Before capture

- Identify client versus server and the target hardware class.
- Define the action that triggers the problem.
- Record the expected frame budget, such as 16.67 ms for 60 FPS.
- Warm the place enough to avoid measuring startup-only work unless startup is the target.

## During analysis

- Analyze a saved snapshot, not live data from `execute_luau`.
- Treat scopes as intervals that can cross frame boundaries.
- Calculate aggregates from raw samples.
- Inspect CPU and GPU timelines before deciding which side is bound.
- Correlate counters and allocations with spikes.
- Dispose LibMP sessions, iterators, and arrays.

## Report

Include reproduction conditions, frame range, worst and typical frame times, top measured contributors, confidence, and a reproducible next step. For a fix, include an equivalent before-and-after capture.

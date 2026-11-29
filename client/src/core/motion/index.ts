// client/src/core/motion/index.ts — Unified Motion & Viewport Engine public surface.
export { frameScheduler, type FrameTaskContext, type FrameTaskHandle, type FrameTaskOptions } from './frame-scheduler'
export { motionCapabilities, type MotionCapabilitiesSnapshot } from './motion-capabilities'
export { observeViewportVisibility } from './viewport-observer'

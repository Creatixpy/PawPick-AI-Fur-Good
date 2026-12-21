import { engagement } from './model'
let session: Promise<import('onnxruntime-web').InferenceSession> | undefined
export async function runBrowserModel(pair: number[][]) {
  try {
    const ort = await import('onnxruntime-web/wasm')
    ort.env.wasm.numThreads = 1
    ort.env.wasm.wasmPaths = {
      wasm: new URL('/models/ort-wasm-simd-threaded.wasm', location.origin).href,
    }
    session ??= ort.InferenceSession.create('/models/cover.onnx', { executionProviders: ['wasm'] })
    const graph = await session,
      inputs = new ort.Tensor('float32', Float32Array.from(pair.flat()), [pair.length, 12])
    const result = await graph.run({ photos: inputs })
    return {
      values: Array.from(result.engagement.data as Float32Array).map((x) =>
        Math.max(1, Math.min(100, x)),
      ),
      onnx: true,
    }
  } catch {
    session = undefined
    return { values: pair.map(engagement), onnx: false }
  }
}

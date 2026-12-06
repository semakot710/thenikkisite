import Foundation
import Vision
import CoreVideo

let directory = URL(fileURLWithPath: CommandLine.arguments[1])
for index in 0..<8 {
  for reverse in [false, true] {
    try autoreleasepool {
      let from = reverse ? (index + 1) % 8 : index
      let to = reverse ? index : (index + 1) % 8
      let handler = VNImageRequestHandler(url: directory.appendingPathComponent("flow-\(from).png"), options: [:])
      let request = VNGenerateOpticalFlowRequest(targetedImageURL: directory.appendingPathComponent("flow-\(to).png"), options: [:])
      request.computationAccuracy = .veryHigh
      request.outputPixelFormat = kCVPixelFormatType_TwoComponent32Float
      try handler.perform([request])
      guard let buffer = request.results?.first?.pixelBuffer else { fatalError("No flow") }
      CVPixelBufferLockBaseAddress(buffer, .readOnly)
      defer { CVPixelBufferUnlockBaseAddress(buffer, .readOnly) }
      let width = CVPixelBufferGetWidth(buffer), height = CVPixelBufferGetHeight(buffer)
      let stride = CVPixelBufferGetBytesPerRow(buffer)
      let address = CVPixelBufferGetBaseAddress(buffer)!
      var data = Data()
      for row in 0..<height { data.append(address.advanced(by: row * stride).assumingMemoryBound(to: UInt8.self), count: width * 8) }
      try data.write(to: directory.appendingPathComponent("flow-\(index)-\(reverse ? "back" : "forward").bin"))
      print("Flow \(from) -> \(to): \(width)x\(height)")
    }
  }
}

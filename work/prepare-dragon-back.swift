import Foundation
import Vision
import CoreImage
import ImageIO
import UniformTypeIdentifiers

let input = URL(fileURLWithPath: CommandLine.arguments[1])
let outputDirectory = URL(fileURLWithPath: CommandLine.arguments[2], isDirectory: true)
guard let source = CGImageSourceCreateWithURL(input as CFURL, nil),
      let full = CGImageSourceCreateImageAtIndex(source, 0, nil) else {
    fatalError("Could not open input image")
}
// Remove only the phone interface, leaving the photographed person intact.
let crop = CGRect(x: 0, y: 229, width: full.width, height: 2516)
guard let photo = full.cropping(to: crop) else { fatalError("Invalid photo crop") }
let original = CIImage(cgImage: photo)
let extent = original.extent
let context = CIContext(options: [.workingColorSpace: CGColorSpace(name: CGColorSpace.sRGB)!])
let handler = VNImageRequestHandler(cgImage: photo, orientation: .up, options: [:])
let request = VNGeneratePersonSegmentationRequest()
request.qualityLevel = .accurate
request.outputPixelFormat = kCVPixelFormatType_OneComponent8
try handler.perform([request])
guard let result = request.results?.first else { fatalError("No person mask") }
let rawMask = CIImage(cvPixelBuffer: result.pixelBuffer)
let mask = rawMask.transformed(by: CGAffineTransform(scaleX: extent.width / rawMask.extent.width,
                                                      y: extent.height / rawMask.extent.height))
let monochrome = original.applyingFilter("CIColorControls", parameters: [kCIInputSaturationKey: 0])
let white = CIImage(color: CIColor(red: 1, green: 1, blue: 1)).cropped(to: extent)
let composite = monochrome.applyingFilter("CIBlendWithMask", parameters: [
    kCIInputBackgroundImageKey: white,
    kCIInputMaskImageKey: mask
]).cropped(to: extent)

func save(_ image: CIImage, _ name: String) throws {
    guard let raster = context.createCGImage(image, from: extent),
          let destination = CGImageDestinationCreateWithURL(outputDirectory.appendingPathComponent(name) as CFURL,
              UTType.png.identifier as CFString, 1, nil) else { fatalError("Cannot create output") }
    CGImageDestinationAddImage(destination, raster, nil)
    guard CGImageDestinationFinalize(destination) else { fatalError("Cannot save output") }
}
try save(mask, "dragon-back-person-mask.png")
try save(composite, "dragon-back-white-draft.png")
print("Saved white-background photo and mask: \(Int(extent.width)) × \(Int(extent.height))")

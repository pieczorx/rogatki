/** Minimalne typy WebHID (Chrome, Edge i Opera na komputerze). TypeScript ich nie ma, bo API nie jest standardem W3C. */
interface HIDReportItem {
  readonly reportSize?: number
  readonly reportCount?: number
}

interface HIDReportInfo {
  readonly reportId?: number
  readonly items?: readonly HIDReportItem[]
}

interface HIDCollectionInfo {
  readonly usagePage?: number
  readonly usage?: number
  readonly inputReports?: readonly HIDReportInfo[]
}

interface HIDInputReportEvent extends Event {
  readonly device: HIDDevice
  readonly reportId: number
  readonly data: DataView
}

interface HIDConnectionEvent extends Event {
  readonly device: HIDDevice
}

interface HIDDevice extends EventTarget {
  readonly opened: boolean
  readonly vendorId: number
  readonly productId: number
  readonly productName: string
  readonly collections: readonly HIDCollectionInfo[]
  open(): Promise<void>
  close(): Promise<void>
  sendReport(reportId: number, data: BufferSource): Promise<void>
  receiveFeatureReport(reportId: number): Promise<DataView>
  addEventListener(type: 'inputreport', listener: (event: HIDInputReportEvent) => void): void
  removeEventListener(type: 'inputreport', listener: (event: HIDInputReportEvent) => void): void
}

interface HIDDeviceFilter {
  vendorId?: number
  productId?: number
  usagePage?: number
  usage?: number
}

interface HID extends EventTarget {
  getDevices(): Promise<HIDDevice[]>
  requestDevice(options: {filters: HIDDeviceFilter[]}): Promise<HIDDevice[]>
  addEventListener(type: 'connect' | 'disconnect', listener: (event: HIDConnectionEvent) => void): void
  removeEventListener(type: 'connect' | 'disconnect', listener: (event: HIDConnectionEvent) => void): void
}

interface Navigator {
  readonly hid?: HID
}

import { describe, it, expect } from 'vitest'
import { ByteBuffer } from '../src/helpers/ByteBuffer.js'
import { Serializer } from '../src/helpers/serializer.js'

const encode = (write: (buffer: ByteBuffer) => void): Uint8Array => {
  const buffer = new ByteBuffer(ByteBuffer.DEFAULT_CAPACITY, ByteBuffer.LITTLE_ENDIAN)
  write(buffer)
  buffer.flip()
  return new Uint8Array(buffer.toBuffer())
}

const encodeAsset = (nai: string, amount: string, legacy = true): Uint8Array =>
  encode((buffer) => {
    Serializer.Asset(buffer, { nai, amount, precision: 0 }, { legacy })
  })

describe('ByteBuffer', () => {
  describe('writeUint64', () => {
    it('should properly encode a number lower than uint32', () => {
      expect(encode((buffer) => buffer.writeUint64(1))).toEqual(
        new Uint8Array([0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00])
      )
    })

    it('should properly encode a number bigger than uint32 into little endian', () => {
      expect(encode((buffer) => buffer.writeUint64(14294967295))).toEqual(
        new Uint8Array([0xff, 0xe3, 0x0b, 0x54, 0x03, 0x00, 0x00, 0x00])
      )
    })
  })

  describe('writeVarint32', () => {
    it('should properly encode a number lower than 0x7f', () => {
      expect(encode((buffer) => buffer.writeVarint32(1))).toEqual(new Uint8Array([0x01]))
    })

    it('should properly encode a number bigger than 0x7f', () => {
      expect(encode((buffer) => buffer.writeVarint32(128))).toEqual(new Uint8Array([0x80, 0x01]))
    })

    it('should properly encode a number bigger than 0x3fff', () => {
      expect(encode((buffer) => buffer.writeVarint32(16384))).toEqual(new Uint8Array([0x80, 0x80, 0x01]))
    })

    it('should properly encode a number bigger than 0x1fffff', () => {
      expect(encode((buffer) => buffer.writeVarint32(2097152))).toEqual(new Uint8Array([0x80, 0x80, 0x80, 0x01]))
    })

    it('should properly encode a number bigger than 0xfffffff', () => {
      expect(encode((buffer) => buffer.writeVarint32(268435456))).toEqual(
        new Uint8Array([0x80, 0x80, 0x80, 0x80, 0x01])
      )
    })
  })

  describe('writeVString', () => {
    it('should properly encode a string', () => {
      const str = 'a' + 'x'.repeat(127) + 'z'
      const expected = new Uint8Array(2 + str.length)
      expected.set([129, 1])
      expected.set(new TextEncoder().encode(str), 2)

      expect(encode((buffer) => buffer.writeVString(str))).toEqual(expected)
    })
  })
})

describe('Serializer.Asset', () => {
  it('should properly encode HIVE asset', () => {
    expect(encodeAsset('@@000000021', '1')).toEqual(
      new Uint8Array([0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x03, 0x53, 0x54, 0x45, 0x45, 0x4d, 0x00, 0x00])
    )
  })

  it('should properly encode HBD asset', () => {
    expect(encodeAsset('@@000000013', '1')).toEqual(
      new Uint8Array([0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x03, 0x53, 0x42, 0x44, 0x00, 0x00, 0x00, 0x00])
    )
  })

  it('should properly encode VESTS asset', () => {
    expect(encodeAsset('@@000000037', '794286587')).toEqual(
      new Uint8Array([0xfb, 0xd9, 0x57, 0x2f, 0x00, 0x00, 0x00, 0x00, 0x06, 0x56, 0x45, 0x53, 0x54, 0x53, 0x00, 0x00])
    )
  })
})

declare module 'json-bigint' {
  const JSONbig: {
    parse(text: string): any
    stringify(
      value: any,
      replacer?: (key: string, value: any) => any,
      space?: string | number
    ): string
  }
  export default JSONbig
}

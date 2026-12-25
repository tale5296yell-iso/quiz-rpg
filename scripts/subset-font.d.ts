// subset-font には型が付いていないので、使う分だけを書く（pnpm letter-font。M22 の D5）
declare module 'subset-font' {
  export default function subsetFont(
    font: Buffer,
    text: string,
    options?: {
      readonly targetFormat?: 'woff2' | 'woff' | 'sfnt'
      readonly preserveNameIds?: readonly number[]
    },
  ): Promise<Buffer>
}

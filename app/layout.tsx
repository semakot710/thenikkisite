import type { Metadata, Viewport } from "next";
import { assetPath } from "@/lib/asset-path";
import "./globals.css";

export const viewport: Viewport = {
  colorScheme: "only light",
  themeColor: "#ffffff",
};

export const metadata: Metadata = {
  title: "THE NIKKI — Black & Grey Tattoo · Санкт-Петербург",
  description: "THE NIKKI — татуировка как искусство. Black & Grey, индивидуальные проекты и галерея работ. Санкт-Петербург. Запись в Telegram, WhatsApp и Instagram.",
  icons: {
    icon: assetPath("/favicon.svg"),
    shortcut: assetPath("/favicon.svg"),
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" style={{ colorScheme: "only light", backgroundColor: "#ffffff" }}>
      <body className="antialiased">
        <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute", overflow: "hidden", pointerEvents: "none" }}>
          <defs>
            <filter id="nikki-photo-vivid" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
              <feComponentTransfer in="SourceGraphic" result="balanced">
                <feFuncR type="table" tableValues="0 .105 .235 .365 .49 .605 .71 .805 .885 .95 1" />
                <feFuncG type="table" tableValues="0 .105 .235 .365 .49 .605 .71 .805 .885 .95 1" />
                <feFuncB type="table" tableValues="0 .105 .235 .365 .49 .605 .71 .805 .885 .95 1" />
              </feComponentTransfer>
              {/* Reduce the warm cast while keeping neutral whites and dark ink unchanged. */}
              <feColorMatrix in="balanced" type="matrix" values=".90 .10 0 0 0  .035 .965 0 0 0  .12 .08 .80 0 0  0 0 0 1 0" result="neutral" />
              <feColorMatrix in="neutral" type="saturate" values=".92" result="color" />
              <feGaussianBlur in="color" stdDeviation=".45" result="soft" />
              <feComposite in="color" in2="soft" operator="arithmetic" k1="0" k2="1.35" k3="-.35" k4="0" />
              <feComposite in2="SourceGraphic" operator="in" />
            </filter>
            <filter id="panther-cutout" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
              <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -.2126 -.7152 -.0722 0 1" />
              <feComponentTransfer>
                <feFuncA type="table" tableValues="0 0 0 .4 1 1 1 1 1 1 1" />
              </feComponentTransfer>
              <feComposite in2="SourceGraphic" operator="in" />
            </filter>
            <filter id="nikki-photo-tone" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
              {/* Lift skin midtones while retaining deep ink and highlight detail. */}
              <feComponentTransfer>
                <feFuncR type="table" tableValues="0 .065 .25 .43 .59 .72 .82 .895 .945 .978 1" />
                <feFuncG type="table" tableValues="0 .065 .25 .43 .59 .72 .82 .895 .945 .978 1" />
                <feFuncB type="table" tableValues="0 .065 .25 .43 .59 .72 .82 .895 .945 .978 1" />
              </feComponentTransfer>
            </filter>
            <filter id="nikki-photo-koi-depth" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
              <feComponentTransfer>
                <feFuncR type="gamma" amplitude="1" exponent="1.15" offset="0" />
                <feFuncG type="gamma" amplitude="1" exponent="1.15" offset="0" />
                <feFuncB type="gamma" amplitude="1" exponent="1.15" offset="0" />
              </feComponentTransfer>
            </filter>
            <filter id="nikki-photo-back-light" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
              <feComponentTransfer>
                <feFuncR type="table" tableValues="0 .08 .25 .43 .59 .72 .82 .90 .95 .98 1" />
                <feFuncG type="table" tableValues="0 .08 .25 .43 .59 .72 .82 .90 .95 .98 1" />
                <feFuncB type="table" tableValues="0 .08 .25 .43 .59 .72 .82 .90 .95 .98 1" />
              </feComponentTransfer>
            </filter>
            <filter id="nikki-photo-lighten" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
              <feComponentTransfer>
                <feFuncR type="table" tableValues="0 .10 .225 .35 .47 .58 .67 .76 .845 .925 1" />
                <feFuncG type="table" tableValues="0 .10 .225 .35 .47 .58 .67 .76 .845 .925 1" />
                <feFuncB type="table" tableValues="0 .10 .225 .35 .47 .58 .67 .76 .845 .925 1" />
              </feComponentTransfer>
            </filter>
          </defs>
        </svg>
        {children}
      </body>
    </html>
  );
}

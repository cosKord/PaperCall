import Link from "next/link";

import { BrandName } from "@/components/brand-name";
import { minecraftBold } from "@/lib/fonts";

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-[#101010] px-[clamp(22px,5vw,74px)] pb-4 pt-7 font-mono text-[13px] font-bold uppercase tracking-[.12em] text-[#e8e5dc]">
      <div className="grid grid-cols-[1.25fr_1fr_1fr_1fr_1fr] gap-8 pb-9 max-[1000px]:grid-cols-3 max-[700px]:grid-cols-2 max-sm:grid-cols-1">
        <div className="grid content-start gap-2">
          <strong className="tracking-[.16em]"><BrandName /></strong>
          <span className="text-[#aaa9a2]">© 2026 · Made with autism</span>
        </div>
        <nav aria-label="Legal" className="grid content-start justify-items-start gap-2">
          <h2 className="m-0 mb-1 text-[14px] tracking-[.18em] text-[#888780]">Legal Stuff</h2>
          <Link className="text-inherit no-underline hover:text-acid" href="/privacy-policy">Privacy policy</Link>
          <Link className="text-inherit no-underline hover:text-acid" href="/website-terms">Website terms</Link>
        </nav>
        <nav aria-label="Links" className="grid content-start justify-items-start gap-2">
          <h2 className="m-0 mb-1 text-[14px] tracking-[.18em] text-[#888780]">Links</h2>
          <a className="text-inherit no-underline hover:text-acid" href="https://github.com/cosKord/PaperCall" rel="noreferrer" target="_blank">GitHub</a>
        </nav>
        <div className="grid content-start justify-items-start gap-2">
          <h2 className="m-0 mb-1 text-[14px] tracking-[.18em] text-[#888780]">Contact</h2>
          <a className="text-inherit normal-case tracking-normal no-underline hover:text-acid" href="mailto:dnyanitbhusari21@gmail.com">dnyanitbhusari21@gmail.com</a>
        </div>
        <nav aria-label="Support" className="grid content-start justify-items-start gap-2">
          <h2 className="m-0 mb-1 text-[14px] tracking-[.18em] text-[#888780]">Support</h2>
          <Link className="text-inherit no-underline hover:text-acid" href="/#how-calls-work">FAQ</Link>
          <a className="text-inherit no-underline hover:text-acid" href="mailto:dnyanitbhusari21@gmail.com?subject=PaperCall%20problem%20report">Report a problem</a>
          <a className="text-inherit no-underline hover:text-acid" href="mailto:dnyanitbhusari21@gmail.com?subject=PaperCall%20feedback">Feedback</a>
        </nav>
      </div>
      <div className="flex justify-end border-t border-[#3a3a38] pt-4">
        <Link className="text-[10px] tracking-[.16em] text-[#aaa9a2] no-underline hover:text-white" href="/#top">
          Back to top ↑
        </Link>
      </div>
      <div aria-hidden="true" className="mt-12 overflow-hidden [container-type:inline-size] max-sm:mt-9 [mask-image:linear-gradient(to_bottom,#000_60%,transparent_100%)]">
        <p
          className={`${minecraftBold.className} m-0 whitespace-nowrap pb-[.12em] text-center text-[clamp(2rem,12.5cqw,12rem)] leading-[1.05] tracking-[-.03em] text-[#e8e5dc]`}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: '<piix-text effect="reveal" palette="candy" pixel="3">PAPERCALL</piix-text>' }}
        />
      </div>
    </footer>
  );
}
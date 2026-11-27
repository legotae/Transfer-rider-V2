"use client";

import { useState } from "react";
import Image from "next/image";
import { Ambulance } from "lucide-react";

export default function LogoBadge({
  src,
  alt,
  className = "h-16 w-16 md:h-20 md:w-20",
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <span
      className={`relative flex shrink-0 items-center justify-center rounded-[1.4rem] bg-white shadow-lg shadow-black/25 ${className}`}
    >
      {failed ? (
        <Ambulance size={30} className="text-navy-700" aria-label={alt} />
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          sizes="96px"
          loading="eager"
          className="object-contain p-2"
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}
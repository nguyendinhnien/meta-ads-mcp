import Image from "next/image";

export const Ad = ({ ad }: { ad: any }) => {
  return (
    <div className="flex items-center gap-2">
      <Image
        className="rounded-md"
        src={ad.creative.thumbnail_url}
        alt="ZPS logo"
        width={30}
        height={30}
        priority
      />
      <small>{ad.name}</small>
    </div>
  );
};

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  ArrowRight,
  Award,
  Building2,
  HeartHandshake,
  Leaf,
  Lightbulb,
  Trophy,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState, Fragment } from "react";

export const DialogListApps = ({}: {}) => {
  const [open, setOpen] = useState(false);

  const handleUpdate = () => {
    setOpen(false);
  };

  const items = [
    {
      icon: <Trophy />,
      title: "Cacheta - Pife - Jogo online",
      category: "Android",
      link: "#",
    },
    {
      icon: <Award />,
      title: "La Viuda Poker Juegos ZingPlay",
      category: "iOS",
      link: "#",
    },
  ];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          Manage
        </Button>
      </DialogTrigger>
      <DialogContent
        className="flex max-w-[425px] flex-col justify-start sm:h-6/10 sm:max-w-9/10"
        onInteractOutside={() => {
          // e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Apps</DialogTitle>
          <DialogDescription>
            {/* Make changes to your adset here. Click save when you're done. */}
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[400px] w-full rounded-md border pb-4">
          {items.map((item, index) => (
            <Fragment key={index}>
              <div className="grid items-center gap-4 px-4 py-5 md:grid-cols-2">
                <div className="order-1 flex items-center gap-2 md:order-none">
                  <span className="bg-muted flex h-14 w-16 shrink-0 items-center justify-center rounded-md">
                    {item.icon}
                  </span>
                  <div className="flex flex-col gap-1">
                    <h3 className="font-semibold">{item.title}</h3>
                    <p className="text-muted-foreground text-sm">{item.category}</p>
                  </div>
                </div>
                <Button variant="outline" asChild>
                  <a className="order-2 ml-auto w-fit gap-2 md:order-none" href={item.link}>
                    <span>View project</span>
                    <ArrowRight className="h-4 w-4" />
                  </a>
                </Button>
              </div>
              <Separator />
            </Fragment>
          ))}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

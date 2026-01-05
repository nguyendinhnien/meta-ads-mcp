"use client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import ConfirmAlert from "@/components/custom/confirm-alert";
import { useKeys } from "@/providers/keys-provider";
import { CreateUpdateGame } from "./create-update";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn, collectLog } from "@/lib/utils";
import { useState, useEffect } from "react";
import { toast } from "sonner";

import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { CheckCircleIcon, EditIcon, TrashIcon } from "lucide-react";
import { useRouter } from "next/navigation"; // For Client

import { useApiGame } from "@/lib/hooks/use-api-game";
import { GameConfig, WorkspaceConfig } from "@/lib/types";
import { useApiWorkspace } from "@/lib/hooks/use-api-workspace";

export const ListGames = ({
  rand,
  triggerRefresh,
}: {
  rand: number;
  triggerRefresh: () => void;
}) => {
  const { keys } = useKeys();
  const router = useRouter();

  const { isLoading, isError, getListGames } = useApiGame();

  const params = useSearchParams();
  /* const [params, setParams] = useState(new URLSearchParams(searchParams));
  // Sync state with URL on external changes (e.g., browser back button)
  useEffect(() => {
    setParams(new URLSearchParams(searchParams));
  }, [searchParams]); */

  const page = parseInt(params.get("page") ?? "1");
  const search = params.get("search") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const userInfo = keys.userInfo;

  const [gameSelect, setGameSelect] = useState<GameConfig | undefined>();
  const [games, setGames] = useState<GameConfig[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [openCreateGame, setOpenCreateGame] = useState<boolean>(false);

  // const [items, setItems] = useState([1, 2, 3]);

  // const [activeId, setActiveId] = useState<number | null>(null);
  const handleEdit = (game: GameConfig) => {
    setGameSelect(game);
    setOpenCreateGame(true);
  };

  useEffect(() => {
    if (!userInfo) return;

    const fetchList = async () => {
      const responseData = await getListGames({
        page,
        search,
        from,
        to,
      });
      const games = responseData?.games ?? [];
      const totalPages = responseData?.totalPages ?? 0;

      // sort with active
      /* games.sort((a: PageConfig, b: PageConfig) =>
        a.isActive === b.isActive ? 0 : a.isActive ? -1 : 1
      ); */
      setGames(games);
      setTotalPages(totalPages);
    };
    fetchList();

    // Collection logs
    collectLog({
      userCode: userInfo.userCode,
      log_action: "LIST_GAME",
    });
  }, [rand, page, search, from, to]);

  const handlePage = (e: any, type: string) => {
    e.preventDefault();
    let newPage = page;
    if (type == "next") {
      newPage = newPage + 1;
    } else {
      newPage = newPage - 1;
    }
    const url = new URL(window.location.href);
    url.searchParams.set("page", newPage.toString());
    window.history.pushState({}, "", url.toString());
  };


  return (
    <div className="bg-muted/30 mx-4 mb-4 flex min-h-[100vh] flex-1 flex-row gap-4 rounded-xl md:min-h-min">
      <div className="light:bg-white relative w-full rounded-xl p-4 shadow-md">
        {/* Make overlay loading */}
        {/* <div className="absolute top-0 left-0 z-50 w-full h-full bg-white bg-opacity-90">
          <div className="p-10 text-center ">Loading...</div>
        </div> */}

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-30">AppNameID</TableHead>
              <TableHead>AppName</TableHead>
              <TableHead className="w-30">Introduction</TableHead>
              <TableHead className="w-30">Images</TableHead>
              <TableHead className="w-15"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isError && (
              <TableRow>
                <TableCell colSpan={5} className="p-10 text-center">
                  Error fetching data
                </TableCell>
              </TableRow>
            )}
            {isLoading && games.length == 0 && (
              <TableRow>
                <TableCell colSpan={5} className="p-10 py-30 text-center">
                  Loading...
                </TableCell>
              </TableRow>
            )}

            {!isLoading && games.length == 0 && (
              <TableRow>
                <TableCell colSpan={5} className="p-10 text-center">
                  No data found
                </TableCell>
              </TableRow>
            )}

            {games.map((game, index) => (
              <TableRow key={index}>
                <TableCell className="text-base">{game.appNameID}</TableCell>
                <TableCell className="text-base font-bold">{game.appName}</TableCell>
                <TableCell className="">{game.introduction != "" ? <CheckCircleIcon className="w-5 h-5" /> : ""}</TableCell>
                <TableCell className="">{game.files.length > 0 ? <CheckCircleIcon className="w-5 h-5" /> : ""}</TableCell>
                <TableCell>
                  <div className="flex space-x-2">
                    <Button onClick={() => handleEdit(game)} variant="outline" size="sm">
                      <EditIcon />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            <TableRow>
              <TableCell colSpan={5}>
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        className={cn(page == 1 && "disabled")}
                        href="#"
                        onClick={(e) => handlePage(e, "prev")}
                      />
                    </PaginationItem>
                    <PaginationItem>
                      <PaginationNext
                        className={cn(totalPages <= page && "disabled")}
                        href="#"
                        onClick={(e) => handlePage(e, "next")}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
      <CreateUpdateGame
        triggerRefresh={triggerRefresh}
        gameSelect={gameSelect}
        setGameSelect={setGameSelect}
        openCreateGame={openCreateGame}
        setOpenCreateGame={setOpenCreateGame}
      />

    </div>
  );
};

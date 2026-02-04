"use client";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { AppleIcon, GoogleIcon } from "@/components/custom/icons";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SaveIcon, Loader2Icon, SearchIcon, ChevronsUpDownIcon, CheckIcon, XIcon } from "lucide-react";
import { useApiUser } from "@/lib/hooks/use-api-user";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { AppConfig, GameConfig, PageConfig, UserConfig, WorkspaceConfig } from "@/lib/types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

interface CreateUserProps {
  openCreateUser: boolean;
  setOpenCreateUser: (open: boolean) => void;
  triggerRefresh: () => void;
  userSelect: UserConfig;
  setUserSelect?: (user: UserConfig | undefined) => void;
  games: GameConfig[];
  pages: PageConfig[];
  apps: AppConfig[];
  workspace: WorkspaceConfig
}


export const CreateUpdateUser = ({
  openCreateUser,
  setOpenCreateUser,
  userSelect,
  setUserSelect,
  triggerRefresh,
  games,
  pages,
  apps,
  workspace,
}: CreateUserProps) => {
  const { isLoading, isError, updateUserPermission } = useApiUser();

  const [openGamesSelect, setOpenGamesSelect] = useState(false);
  const [openPagesSelect, setOpenPagesSelect] = useState(false);
  const [openAppsSelect, setOpenAppsSelect] = useState(false);

  const [gamesSelected, setGamesSelected] = useState<string[]>(userSelect?.manageGames ?? []);
  const [pagesSelected, setPagesSelected] = useState<string[]>(userSelect?.managePages ?? []);
  const [appsSelected, setAppsSelected] = useState<string[]>(userSelect?.manageApps ?? []);

  useEffect(() => {
    if (userSelect) {
      setGamesSelected(userSelect?.manageGames ?? []);
      setPagesSelected(userSelect?.managePages ?? []);
      setAppsSelected(userSelect?.manageApps ?? []);
    }
  }, [userSelect]);

  const handleSubmit = async () => {

    const filterAppsSelected = appsSelected.filter((appCode) => {
      const app = apps.find((app) => app.appCode === appCode || app.applicationId === appCode);
      return app ? true : false;
    });

    const payload = {
      manageGames: gamesSelected,
      managePages: pagesSelected,
      manageApps: filterAppsSelected,
    };

    let response;
    if (userSelect) {
      // Update user name
      response = await updateUserPermission({
        ...payload,
        userCode: userSelect.userCode,
        workspaceCode: workspace.workspaceCode,
      });
      if (response.result !== "success") {
        if (response.error) {
          toast.error(response.error);
        } else {
          console.log(response);
          toast.error("Failed to update user");
        }
      } else {
        toast.success("Updated user successfully");
        setOpenCreateUser(false);
        triggerRefresh();
        setGamesSelected([]);
        setPagesSelected([]);
        setAppsSelected([]);
      }
    }
  }

  const handleClose = (v: boolean) => {
    setOpenCreateUser(v);
    if (v === false) {
      if (setUserSelect) {
        setUserSelect(undefined);
      }
    }
  };


  const handlePagesSelect = (currentValue: string) => {
    const page = pages.find(
      (page) =>
        `${page.name}-${page.pageId}` === currentValue,
    );
    if (page) {
      const exists = pagesSelected.some(
        (selected) => selected === page.pageId
      );
      let updatedPages;
      if (exists) {
        updatedPages = pagesSelected.filter(
          (selected) => selected !== page.pageId
        );
      } else {
        updatedPages = [...pagesSelected, page.pageId];
      }
      setPagesSelected(updatedPages);
    }
  };

  const handleRemovePage = (indx: number) => {
    const updatedPages = pagesSelected.filter(
      (item, index) => index !== indx,
    );
    setPagesSelected(updatedPages);
  };

  // Sort pages so that selected pages appear at the top, preserving their selection order,
  // followed by unselected pages sorted alphabetically by name.
  const sortPages = [
    // Selected pages in the order of pagesSelected
    ...pagesSelected
      .map((selectedId) => pages.find((page) => page.pageId === selectedId))
      .filter((page): page is PageConfig => !!page),
    // Unselected pages sorted alphabetically
    ...pages
      .filter((page) => !pagesSelected.includes(page.pageId))
      .sort((a, b) => a.name.localeCompare(b.name)),
  ];



  const handleAppsSelect = (currentValue: string) => {
    const app = apps.find(
      (app) =>
        `${app.name} - ${app.applicationId} - ${app.appCode}` === currentValue,
    );
    if (app) {
      const exists = appsSelected.some(
        (selected) => selected === app.appCode
      );
      let updatedApps;
      if (exists) {
        updatedApps = appsSelected.filter(
          (selected) => selected !== app.appCode
        );
      } else {
        updatedApps = [...appsSelected, app.appCode];
      }
      setAppsSelected(updatedApps);
    }
  };

  const handleRemoveApp = (indx: number) => {
    const updatedApps = appsSelected.filter(
      (item, index) => index !== indx,
    );
    setAppsSelected(updatedApps);
  };

  const sortApps = [
    // Selected apps in the order of appsSelected
    ...appsSelected
      .map((selectedId) => apps.find((app) => (app.appCode === selectedId || app.applicationId === selectedId)))
      .filter((app): app is AppConfig => !!app),
    // Unselected apps sorted by platform, then alphabetically
    ...apps
      .filter((app) => (!appsSelected.includes(app.appCode)) && (!appsSelected.includes(app.applicationId)))
      .sort((a, b) => {
        return a.name.localeCompare(b.name);
      }),
  ];

  // Games
  const handleGamesSelect = (currentValue: string) => {
    const game = games.find(
      (game) =>
        `${game.appName}-${game.appNameID}` === currentValue,
    );
    if (game) {
      const exists = gamesSelected.some(
        (selected) => selected === game.appNameID
      );
      let updatedGames;
      if (exists) {
        updatedGames = gamesSelected.filter(
          (selected) => selected !== game.appNameID
        );
      } else {
        updatedGames = [...gamesSelected, game.appNameID];
      }
      setGamesSelected(updatedGames);
    }
  };

  const handleRemoveGame = (indx: number) => {
    const updatedGames = gamesSelected.filter(
      (item, index) => index !== indx,
    );
    setGamesSelected(updatedGames);
  };

  const sortGames = [
    // Selected games in the order of gamesSelected
    ...gamesSelected
      .map((selectedId) => games.find((game) => game.appNameID === selectedId))
      .filter((game): game is GameConfig => !!game),
    // Unselected games sorted by platform, then alphabetically
    ...games
      .filter((game) => !gamesSelected.includes(game.appNameID))
      .sort((a, b) => {
        return a.appName.localeCompare(b.appName);
      }),
  ];

  return (
    <Dialog open={openCreateUser} onOpenChange={(v) => handleClose(v)}>
      <DialogContent
        className="max-w-[425px] sm:max-w-[625px]"
        onInteractOutside={() => {
          // e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>Update Permission</DialogTitle>
          <DialogDescription>
            {/* Make changes to your campaign here. Click save when you're done. */}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label
              className="text-right"
            >
              Manage Pages
            </Label>
            <Button variant="outline" type="button" onClick={() => setOpenPagesSelect(true)} className="col-span-3 w-full text-left">
              <div className="flex w-full items-center gap-2 truncate">
                <SearchIcon className="h-4 w-4 text-gray-500" />
                {pagesSelected.length > 0
                  ? `${pagesSelected.length} selected`
                  : "Select pages..."}
              </div>
              <ChevronsUpDownIcon className="opacity-50" />
            </Button>

            <CommandDialog open={openPagesSelect} onOpenChange={setOpenPagesSelect}>
              <CommandInput placeholder="Filter pages..." autoFocus={true} />
              <CommandList>
                <CommandEmpty>No pages found.</CommandEmpty>
                <CommandGroup>
                  {sortPages.filter((page) => workspace?.managePages.includes(page.pageId)).map((page) => (
                    <CommandItem
                      key={`pages-${page.pageId}`}
                      value={`${page.name}-${page.pageId}`}
                      onSelect={handlePagesSelect}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <span>{page.name} #{page.pageId}</span>
                      </div>
                      {pagesSelected.some(
                        (selected) => selected === page.pageId
                      ) && (
                          <CheckIcon className="h-4 w-4 text-primary" />
                        )}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </CommandDialog>

            <div className={cn("w-full col-span-4 flex max-h-[90px] min-h-[30px] flex-wrap gap-2 overflow-y-auto", pagesSelected.length == 0 && "hidden")}>
              {pagesSelected.length > 0 && (
                <>
                  {pagesSelected.map((pageId, indx) => {
                    const page = pages.find((p) => p.pageId === pageId);
                    if (!page) return null;
                    return (
                      <Badge key={`${page.pageId}-${indx}`} variant="secondary" className="flex items-center gap-1">
                        {page.name} #{page.pageId}
                        {workspace?.managePages.includes(page.pageId) && <button
                          className="ring-offset-background focus:ring-ring ml-1 rounded-full outline-none focus:ring-2 focus:ring-offset-2"
                          onClick={() => handleRemovePage(indx)}
                          type="button"
                        >
                          <XIcon className="h-3 w-3" />
                        </button>}
                      </Badge>
                    );
                  })}
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-4 items-center gap-4">
            <Label
              className="text-right"
            >
              Manage Apps
            </Label>
            <Button variant="outline" type="button" onClick={() => setOpenAppsSelect(true)} className="col-span-3 w-full text-left">
              <div className="flex w-full items-center gap-2 truncate">
                <SearchIcon className="h-4 w-4 text-gray-500" />
                {appsSelected.length > 0
                  ? `${appsSelected.length} selected`
                  : "Select apps..."}
              </div>
              <ChevronsUpDownIcon className="opacity-50" />
            </Button>

            <CommandDialog open={openAppsSelect} onOpenChange={setOpenAppsSelect} /* commandProps={{
              // shouldFilter: false,
              filter: (value: string, search: string) => {
                if (value.toLowerCase().includes(search.toLowerCase())) return 1;
                return 0;
              }
            }} */>
              <Command filter={(value: string, search: string) => {
                if (value.toLowerCase().includes(search.toLowerCase())) return 1;
                return 0;
              }
              }>
                <CommandInput placeholder="Filter apps..." autoFocus={true} />
                <CommandList >
                  <CommandEmpty>No apps found.</CommandEmpty>
                  <CommandGroup>
                    {sortApps.filter((app) => workspace?.manageApps.includes(app.appCode) || workspace?.manageApps.includes(app.applicationId)).map((app) => (
                      <CommandItem
                        key={`apps-${app.appCode}`}
                        value={`${app.name} - ${app.applicationId} - ${app.appCode}`}
                        onSelect={handleAppsSelect}
                        className="flex items-center justify-between"
                      // disabled={!workspace?.manageApps.includes(app.appCode) && !workspace?.manageApps.includes(app.applicationId)}
                      >
                        <div className="flex items-center gap-2">
                          {app.platform === "iOS" ? (
                            <AppleIcon size={18} />
                          ) : app.platform === "Android" ? (
                            <GoogleIcon size={18} />
                          ) : null}
                          <span>{app.name} #{app.applicationId}</span>
                        </div>
                        {appsSelected.some(
                          (selected) => (selected === app.appCode || selected === app.applicationId)
                        ) && (
                            <CheckIcon className="h-4 w-4 text-primary" />
                          )}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </CommandDialog>

            <div className={cn("w-full col-span-4 flex max-h-[90px] min-h-[30px] flex-wrap gap-2 overflow-y-auto", appsSelected.length == 0 && "hidden")}>
              {appsSelected.length > 0 && (
                <>
                  {appsSelected.map((appId, indx) => {
                    const app = apps.find((a) => (a.appCode === appId || a.applicationId === appId));
                    if (!app) return null;
                    return (
                      <Badge key={`${app.appCode}-${indx}`} variant="secondary" className="flex items-center gap-1">
                        {app.platform === "iOS" ? (
                          <AppleIcon size={18} />
                        ) : app.platform === "Android" ? (
                          <GoogleIcon size={18} />
                        ) : null}
                        {app.name} #{app.applicationId}
                        {(workspace?.manageApps.includes(app.appCode) || workspace?.manageApps.includes(app.applicationId)) && <button
                          className="ring-offset-background focus:ring-ring ml-1 rounded-full outline-none focus:ring-2 focus:ring-offset-2"
                          onClick={() => handleRemoveApp(indx)}
                          type="button"
                        >
                          <XIcon className="h-3 w-3" />
                        </button>}
                      </Badge>
                    );
                  })}
                </>
              )}
            </div>
          </div>


          <div className="grid grid-cols-4 items-center gap-4">
            <Label
              className="text-right"
            >
              Manage Games
            </Label>

            {/* <Button variant="outline" type="button" onClick={() => setOpenGamesSelect(true)}>Edit Profile</Button> */}

            <Button variant="outline" type="button" onClick={() => setOpenGamesSelect(true)} className="col-span-3 w-full text-left">
              <div className="flex w-full items-center gap-2 truncate">
                <SearchIcon className="h-4 w-4 text-gray-500" />
                {gamesSelected.length > 0
                  ? `${gamesSelected.length} selected`
                  : "Select games..."}
              </div>
              <ChevronsUpDownIcon className="opacity-50" />
            </Button>

            <CommandDialog open={openGamesSelect} onOpenChange={setOpenGamesSelect} /* commandProps={{
              // shouldFilter: false,
              filter: (value: string, search: string) => {
                if (value.toLowerCase().includes(search.toLowerCase())) return 1;
                return 0;
              }
            }} */>
              <CommandInput placeholder="Filter games..." autoFocus={true} />
              <CommandList>
                <CommandEmpty>No games found.</CommandEmpty>
                <CommandGroup>
                  {sortGames.filter((game) => workspace?.manageGames.includes(game.appNameID)).map((game) => (
                    <CommandItem
                      key={`games-${game.appNameID}`}
                      value={`${game.appName}-${game.appNameID}`}
                      onSelect={handleGamesSelect}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <span>{game.appName} #{game.appNameID}</span>
                      </div>
                      {gamesSelected.some(
                        (selected) => selected === game.appNameID
                      ) && (
                          <CheckIcon className="h-4 w-4 text-primary" />
                        )}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </CommandDialog>
            <div className={cn("w-full col-span-4 flex max-h-[90px] min-h-[30px] flex-wrap gap-2 overflow-y-auto", gamesSelected.length == 0 && "hidden")}>
              {gamesSelected.length > 0 && (
                <>
                  {gamesSelected.map((gameId, indx) => {
                    const game = games.find((g) => g.appNameID === gameId);
                    if (!game) return null;
                    return (
                      <Badge key={`${game.appNameID}-${indx}`} variant="secondary" className="flex items-center gap-1">
                        {game.appName} #{game.appNameID}
                        {workspace?.manageGames.includes(game.appNameID) && <button
                          className="ring-offset-background focus:ring-ring ml-1 rounded-full outline-none focus:ring-2 focus:ring-offset-2"
                          onClick={() => handleRemoveGame(indx)}
                          type="button"
                        >
                          <XIcon className="h-3 w-3" />
                        </button>}
                      </Badge>
                    );
                  })}
                </>
              )}
            </div>
          </div>


          <div className="grid grid-cols-4 items-center gap-4">
            <div></div>
            <div className="col-span-3">
              <Button onClick={handleSubmit} type="button" disabled={isLoading}>
                <SaveIcon className="mr-2 h-4 w-4" />{" "}
                {isLoading ? (
                  <Loader2Icon className="h-5 w-5 animate-spin" />
                ) : (
                  <span>Save</span>
                )}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

"use client";
import { useMemo } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TagInput } from "@/components/ui/tag-input";
import { useApiAppV2 } from "@/lib/hooks/use-api-app-v2";
import { useKeys } from "@/providers/keys-provider";
import {
  APP_NAME_MAX,
  APP_NAME_RE,
  GENRE_MAX,
  ISO_MARKET_RE,
  LTV_CURRENCIES,
  TARGET_MARKETS_MAX,
  type App,
  type LtvCurrency,
} from "@/lib/types/app";
import { EntityEditor } from "@/components/layout/pages/knowledge/EntityEditor";
import { VI_LABELS } from "./strings";

const formSchema = z.object({
  appName: z
    .string()
    .min(1, { message: VI_LABELS.validation_appName_required })
    .max(APP_NAME_MAX, { message: VI_LABELS.validation_appName_format })
    .regex(APP_NAME_RE, { message: VI_LABELS.validation_appName_format }),
  genre: z
    .string()
    .max(GENRE_MAX, { message: VI_LABELS.validation_genre_max })
    .optional()
    .or(z.literal("")),
  target_markets: z
    .array(
      z.string().regex(ISO_MARKET_RE, {
        message: VI_LABELS.validation_target_markets_format,
      }),
    )
    .min(1, { message: VI_LABELS.validation_target_markets_required })
    .max(TARGET_MARKETS_MAX, {
      message: VI_LABELS.validation_target_markets_max,
    }),
  current_ltv_d30: z
    .union([z.number().min(0, { message: VI_LABELS.validation_ltv_min }), z.literal("")])
    .optional(),
  ltv_currency: z.enum(LTV_CURRENCIES, {
    required_error: VI_LABELS.validation_ltv_currency_required,
  }),
});

type FormValues = z.infer<typeof formSchema>;

export function AppEditor({
  mode,
  initial,
  isAdmin,
}: {
  mode: "create" | "edit";
  initial?: App;
  isAdmin: boolean;
}) {
  const router = useRouter();
  const { isLoading, createApp, updateApp, archiveApp } = useApiAppV2();
  const { keys } = useKeys();

  // Game-level natural keys (slug, e.g. `tonk_us`) the current user can register
  // an app under. Admin sees the full workspace pool; others see the intersection
  // of workspace.manageGames and userInfo.manageGames — same admin-override
  // pattern as machine-automation/home.tsx:305-322.
  const scopedGames = useMemo(() => {
    const games = keys?.games ?? [];
    const workspaceGames = keys?.workspace?.manageGames;
    const userGames = keys?.userInfo?.permission?.admin
      ? workspaceGames
      : keys?.userInfo?.manageGames;
    if (!Array.isArray(games) || !Array.isArray(workspaceGames) || !Array.isArray(userGames)) {
      return [];
    }
    return games.filter(
      (g) => workspaceGames.includes(g.appNameID) && userGames.includes(g.appNameID),
    );
  }, [keys?.games, keys?.workspace?.manageGames, keys?.userInfo?.manageGames, keys?.userInfo?.permission?.admin]);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      appName: initial?.appName ?? "",
      genre: initial?.genre ?? "",
      target_markets: initial?.target_markets ?? [],
      current_ltv_d30:
        typeof initial?.current_ltv_d30 === "number"
          ? initial.current_ltv_d30
          : "",
      ltv_currency: ((initial?.ltv_currency as LtvCurrency) ??
        "USD") as LtvCurrency,
    },
  });

  const onSubmit = async (values: FormValues) => {
    if (!isAdmin) return;
    const ltv =
      values.current_ltv_d30 === "" || values.current_ltv_d30 === undefined
        ? null
        : Number(values.current_ltv_d30);
    if (mode === "create") {
      const res = await createApp({
        appName: values.appName,
        genre: values.genre || null,
        target_markets: values.target_markets,
        current_ltv_d30: ltv,
        ltv_currency: values.ltv_currency,
      });
      if (res.result === "success") {
        toast.success(VI_LABELS.toast_create_success);
        router.push("/knowledge/apps");
      } else {
        toast.error(res.error || VI_LABELS.toast_error_generic);
      }
      return;
    }
    if (!initial) return;
    const res = await updateApp(initial.id, {
      genre: values.genre || null,
      target_markets: values.target_markets,
      current_ltv_d30: ltv,
      ltv_currency: values.ltv_currency,
    });
    if (res.result === "success") {
      toast.success(VI_LABELS.toast_update_success);
      router.push("/knowledge/apps");
    } else {
      toast.error(res.error || VI_LABELS.toast_error_generic);
    }
  };

  const handleArchive = async () => {
    if (!initial || !isAdmin) return;
    const res = await archiveApp(initial.id);
    if (res.result === "success") {
      toast.success(VI_LABELS.toast_archive_success);
      router.push("/knowledge/apps");
    } else {
      toast.error(res.error || VI_LABELS.toast_error_generic);
    }
  };

  const isEdit = mode === "edit";
  const canDelete = isEdit && isAdmin && (initial?.active ?? false);

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <EntityEditor
          mode={mode}
          isSubmitting={isLoading}
          canEdit={isAdmin}
          canDelete={canDelete}
          onCancel={() => router.push("/knowledge/apps")}
          onDelete={canDelete ? handleArchive : undefined}
          labels={{
            submit: isEdit
              ? VI_LABELS.btn_submit_edit
              : VI_LABELS.btn_submit_create,
            submitting: VI_LABELS.btn_submitting,
            cancel: VI_LABELS.btn_cancel,
            delete: VI_LABELS.btn_archive,
            deleteConfirmTitle: VI_LABELS.archive_confirm_title,
            deleteConfirmDescription: VI_LABELS.archive_confirm_description,
            deleteConfirmCancel: VI_LABELS.archive_confirm_cancel,
            deleteConfirmConfirm: VI_LABELS.archive_confirm_confirm,
          }}
          testId="app-editor"
        >
          <FormField
            control={form.control}
            name="appName"
            render={({ field }) => {
              const noScope = !isEdit && scopedGames.length === 0;
              return (
                <FormItem>
                  <FormLabel>{VI_LABELS.field_appName}</FormLabel>
                  {isEdit ? (
                    // Slug is immutable post-create per BE; show the saved value
                    // verbatim even if it's no longer in the user's current scope.
                    <FormControl>
                      <Input
                        {...field}
                        disabled
                        aria-describedby="appName-help"
                      />
                    </FormControl>
                  ) : (
                    <Select
                      value={field.value || undefined}
                      onValueChange={field.onChange}
                      disabled={!isAdmin || noScope}
                    >
                      <FormControl>
                        <SelectTrigger aria-describedby="appName-help">
                          <SelectValue placeholder={VI_LABELS.field_appName_placeholder} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {scopedGames.map((g) => (
                          <SelectItem key={g.appNameID} value={g.appName}>
                            {g.appName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  <FormDescription id="appName-help">
                    {isEdit
                      ? VI_LABELS.field_appName_help_edit
                      : noScope
                        ? VI_LABELS.field_appName_help_no_scope
                        : VI_LABELS.field_appName_help_create}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              );
            }}
          />

          <FormField
            control={form.control}
            name="genre"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{VI_LABELS.field_genre}</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    disabled={!isAdmin}
                    placeholder={VI_LABELS.field_genre_placeholder}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="target_markets"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{VI_LABELS.field_target_markets}</FormLabel>
                <FormControl>
                  <TagInput
                    value={field.value ?? []}
                    onChange={(next) =>
                      field.onChange(next.map((t) => t.toUpperCase()))
                    }
                    placeholder={VI_LABELS.field_target_markets_placeholder}
                    disabled={!isAdmin}
                  />
                </FormControl>
                <FormDescription>
                  {VI_LABELS.field_target_markets_help}
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="current_ltv_d30"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{VI_LABELS.field_current_ltv_d30}</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.0001"
                      disabled={!isAdmin}
                      placeholder={VI_LABELS.field_current_ltv_d30_placeholder}
                      value={field.value ?? ""}
                      onChange={(e) =>
                        field.onChange(
                          e.target.value === "" ? "" : Number(e.target.value),
                        )
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="ltv_currency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{VI_LABELS.field_ltv_currency}</FormLabel>
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={!isAdmin}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="USD" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {LTV_CURRENCIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </EntityEditor>
      </form>
    </Form>
  );
}

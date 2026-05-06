"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useKeys } from "@/providers/keys-provider";
import { useApiPrinciple } from "@/lib/hooks/use-api-principle";
import { isFormLocked } from "@/lib/hooks/use-principle-approval";
import {
  CAVEAT_INLINE_MAX,
  PRINCIPLE_DOMAINS,
  PRINCIPLE_TEXT_MAX,
  type Principle,
  type PrincipleDomain,
  type PrincipleHistory,
} from "@/lib/types/principle";
import { HistoryTimeline } from "./HistoryTimeline";
import { LifecycleActionButton } from "./LifecycleActionButton";
import { VI_LABELS, domainLabel } from "./strings";

const formSchema = z.object({
  principle_text: z
    .string()
    .min(1, { message: "Bắt buộc" })
    .max(PRINCIPLE_TEXT_MAX, {
      message: `Tối đa ${PRINCIPLE_TEXT_MAX} ký tự`,
    }),
  domain: z.enum(PRINCIPLE_DOMAINS as readonly [string, ...string[]], {
    required_error: "Bắt buộc",
  }),
  caveat_inline: z
    .string()
    .max(CAVEAT_INLINE_MAX, { message: `Tối đa ${CAVEAT_INLINE_MAX} ký tự` })
    .optional()
    .or(z.literal("")),
});

type FormValues = z.infer<typeof formSchema>;

export function PrincipleEditor({
  mode,
  initial,
  history,
}: {
  mode: "new" | "edit";
  initial?: Principle;
  // Edit mode only — same payload shape as the review page passes to
  // HistoryTimeline. Null/undefined when the page hasn't loaded history yet
  // or in "new" mode where there's no prior version to surface.
  history?: PrincipleHistory | null;
}) {
  const router = useRouter();
  const { keys } = useKeys();
  const userInfo = keys?.userInfo;
  const { isLoading, createPrinciple, submitPrinciple } = useApiPrinciple();
  const locked = mode === "edit" && initial ? isFormLocked(initial) : false;

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      principle_text: initial?.principle_text ?? "",
      domain: (initial?.domain ?? "general") as PrincipleDomain,
      caveat_inline: initial?.caveat_inline ?? "",
    },
  });

  const principleText = form.watch("principle_text") ?? "";
  const caveat = form.watch("caveat_inline") ?? "";

  const onSubmit = async (values: FormValues) => {
    const payload = {
      principle_text: values.principle_text,
      domain: values.domain as PrincipleDomain,
      caveat_inline: values.caveat_inline?.trim() ? values.caveat_inline : null,
    };

    let res;
    if (mode === "new") {
      // POST creates draft → PUT triggers pending_approval
      // (Stage 1.5 BA decision: single Submit button, POST→PUT chain).
      const created = await createPrinciple(payload);
      if (created.result !== "success" || !created.principle) {
        toast.error(created.error || VI_LABELS.toast_error_generic);
        return;
      }
      res = await submitPrinciple(created.principle.id, payload);
    } else if (initial) {
      res = await submitPrinciple(initial.id, payload);
    } else {
      toast.error(VI_LABELS.toast_error_generic);
      return;
    }

    if (res?.result !== "success") {
      toast.error(res?.error || VI_LABELS.toast_error_generic);
      return;
    }
    toast.success(VI_LABELS.toast_submit_success);
    router.push("/knowledge/principles");
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="mx-4 mb-4 max-w-3xl space-y-6 rounded-xl bg-white p-6 shadow-md"
      >
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-xl font-bold">
            {mode === "new" ? VI_LABELS.page_title_new : VI_LABELS.page_title_edit}
          </h1>
          {mode === "edit" && initial ? (
            <div className="flex items-center gap-2">
              <HistoryTimeline history={history ?? null} />
              <LifecycleActionButton
                principle={initial}
                governanceRole={userInfo?.governanceRole}
                permissionAdmin={userInfo?.permission?.admin}
                onSuccess={() => router.push("/knowledge/principles")}
              />
            </div>
          ) : null}
        </div>

        {locked ? (
          <div
            role="alert"
            className="rounded-md border border-[var(--border-warning)] bg-[var(--bg-warning)] p-3 text-sm text-[var(--fg-warning)]"
          >
            {VI_LABELS.edit_lock_banner}
          </div>
        ) : null}

        <FormField
          control={form.control}
          name="principle_text"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{VI_LABELS.field_principle_text}</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  rows={5}
                  maxLength={PRINCIPLE_TEXT_MAX}
                  disabled={locked}
                  aria-describedby="principle-text-counter"
                />
              </FormControl>
              <FormDescription id="principle-text-counter">
                {VI_LABELS.counter_limit(principleText.length, PRINCIPLE_TEXT_MAX)}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="domain"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{VI_LABELS.field_domain}</FormLabel>
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={locked}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={VI_LABELS.field_domain} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {PRINCIPLE_DOMAINS.map((d) => (
                    <SelectItem key={d} value={d}>
                      {domainLabel(d)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="caveat_inline"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{VI_LABELS.field_caveat_inline}</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  rows={3}
                  maxLength={CAVEAT_INLINE_MAX}
                  disabled={locked}
                  aria-describedby="caveat-counter"
                />
              </FormControl>
              <FormDescription id="caveat-counter">
                {VI_LABELS.counter_limit(caveat.length, CAVEAT_INLINE_MAX)}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/knowledge/principles")}
          >
            {VI_LABELS.btn_cancel}
          </Button>
          <Button type="submit" disabled={isLoading || locked}>
            {VI_LABELS.btn_submit_for_approval}
          </Button>
        </div>
      </form>
    </Form>
  );
}

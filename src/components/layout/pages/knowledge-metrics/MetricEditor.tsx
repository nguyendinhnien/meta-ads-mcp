"use client";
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
import { Textarea } from "@/components/ui/textarea";
import { useApiMetric } from "@/lib/hooks/use-api-metric";
import {
  ATTRIBUTION_SOURCE_MAX,
  MCP_BINDING_MAX,
  METRIC_KEY_MAX,
  METRIC_KEY_RE,
  UNIT_MAX,
  type Metric,
} from "@/lib/types/metric";
import { EntityEditor } from "@/components/layout/pages/knowledge/EntityEditor";
import { VI_LABELS } from "./strings";

const formSchema = z.object({
  metric_key: z
    .string()
    .min(1, { message: VI_LABELS.validation_metric_key_required })
    .max(METRIC_KEY_MAX, { message: VI_LABELS.validation_metric_key_format })
    .regex(METRIC_KEY_RE, { message: VI_LABELS.validation_metric_key_format }),
  definition: z
    .string()
    .min(1, { message: VI_LABELS.validation_definition_required }),
  caveats: z.string().optional().or(z.literal("")),
  attribution_source: z
    .string()
    .min(1, { message: VI_LABELS.validation_attribution_source_required })
    .max(ATTRIBUTION_SOURCE_MAX, {
      message: VI_LABELS.validation_attribution_source_max,
    }),
  unit: z
    .string()
    .min(1, { message: VI_LABELS.validation_unit_required })
    .max(UNIT_MAX, { message: VI_LABELS.validation_unit_max }),
  mcp_binding: z
    .string()
    .max(MCP_BINDING_MAX, { message: VI_LABELS.validation_mcp_binding_max })
    .optional()
    .or(z.literal("")),
});

type FormValues = z.infer<typeof formSchema>;

export function MetricEditor({
  mode,
  initial,
  isAdmin,
}: {
  mode: "create" | "edit";
  initial?: Metric;
  isAdmin: boolean;
}) {
  const router = useRouter();
  const { isLoading, createMetric, updateMetric, deleteMetric } = useApiMetric();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      metric_key: initial?.metric_key ?? "",
      definition: initial?.definition ?? "",
      caveats: initial?.caveats ?? "",
      attribution_source: initial?.attribution_source ?? "",
      unit: initial?.unit ?? "",
      mcp_binding: initial?.mcp_binding ?? "",
    },
  });

  const onSubmit = async (values: FormValues) => {
    if (!isAdmin) return;
    if (mode === "create") {
      const res = await createMetric({
        metric_key: values.metric_key,
        definition: values.definition,
        caveats: values.caveats || null,
        attribution_source: values.attribution_source,
        unit: values.unit,
        mcp_binding: values.mcp_binding || null,
      });
      if (res.result === "success") {
        toast.success(VI_LABELS.toast_create_success);
        router.push("/knowledge/metrics");
      } else {
        toast.error(res.error || VI_LABELS.toast_error_generic);
      }
      return;
    }
    if (!initial) return;
    const res = await updateMetric(initial.id, {
      definition: values.definition,
      caveats: values.caveats || null,
      attribution_source: values.attribution_source,
      unit: values.unit,
      mcp_binding: values.mcp_binding || null,
    });
    if (res.result === "success") {
      toast.success(VI_LABELS.toast_update_success);
      router.push("/knowledge/metrics");
    } else {
      toast.error(res.error || VI_LABELS.toast_error_generic);
    }
  };

  const handleDelete = async () => {
    if (!initial || !isAdmin) return;
    const res = await deleteMetric(initial.id);
    if (res.result === "success") {
      toast.success(VI_LABELS.toast_delete_success);
      router.push("/knowledge/metrics");
    } else {
      toast.error(res.error || VI_LABELS.toast_error_generic);
    }
  };

  const isEdit = mode === "edit";
  const canDelete = isEdit && isAdmin;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <EntityEditor
          mode={mode}
          isSubmitting={isLoading}
          canEdit={isAdmin}
          canDelete={canDelete}
          onCancel={() => router.push("/knowledge/metrics")}
          onDelete={canDelete ? handleDelete : undefined}
          labels={{
            submit: isEdit
              ? VI_LABELS.btn_submit_edit
              : VI_LABELS.btn_submit_create,
            submitting: VI_LABELS.btn_submitting,
            cancel: VI_LABELS.btn_cancel,
            delete: VI_LABELS.btn_delete,
            deleteConfirmTitle: VI_LABELS.delete_confirm_title,
            deleteConfirmDescription: VI_LABELS.delete_confirm_description,
            deleteConfirmCancel: VI_LABELS.delete_confirm_cancel,
            deleteConfirmConfirm: VI_LABELS.delete_confirm_confirm,
          }}
          testId="metric-editor"
        >
          <FormField
            control={form.control}
            name="metric_key"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{VI_LABELS.field_metric_key}</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    disabled={isEdit || !isAdmin}
                    placeholder="cpi_d7"
                    aria-describedby="metric_key-help"
                    className="font-mono"
                  />
                </FormControl>
                <FormDescription id="metric_key-help">
                  {isEdit
                    ? VI_LABELS.field_metric_key_help_edit
                    : VI_LABELS.field_metric_key_help_create}
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="definition"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{VI_LABELS.field_definition}</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    disabled={!isAdmin}
                    placeholder={VI_LABELS.field_definition_placeholder}
                    rows={4}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="caveats"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{VI_LABELS.field_caveats}</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    disabled={!isAdmin}
                    placeholder={VI_LABELS.field_caveats_placeholder}
                    rows={3}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="attribution_source"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{VI_LABELS.field_attribution_source}</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      disabled={!isAdmin}
                      placeholder={
                        VI_LABELS.field_attribution_source_placeholder
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="unit"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{VI_LABELS.field_unit}</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      disabled={!isAdmin}
                      placeholder={VI_LABELS.field_unit_placeholder}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="mcp_binding"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{VI_LABELS.field_mcp_binding}</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    disabled={!isAdmin}
                    placeholder={VI_LABELS.field_mcp_binding_placeholder}
                    className="font-mono text-sm"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </EntityEditor>
      </form>
    </Form>
  );
}

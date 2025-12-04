import DashboardLayout from "@/components/DashboardLayout";
import AdminHeader from "@/components/AdminHeader";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useState, useEffect } from "react";
import { toast } from "sonner";

const DESIGN_TEMPLATES = [
  { id: "default", name: "デフォルト", description: "シンプルで清潔感のあるデザイン" },
  { id: "modern", name: "モダン", description: "洗練された現代的なデザイン" },
  { id: "natural", name: "ナチュラル", description: "自然で温かみのあるデザイン" },
];

export default function AdminDesign() {
  const { data: currentTemplate, isLoading } = trpc.settings.getDesignTemplate.useQuery();
  const setSetting = trpc.settings.set.useMutation();
  const [selectedTemplate, setSelectedTemplate] = useState("default");

  useEffect(() => {
    if (currentTemplate) {
      setSelectedTemplate(currentTemplate);
    }
  }, [currentTemplate]);

  const handleSave = async () => {
    try {
      await setSetting.mutateAsync({
        key: "design_template",
        value: selectedTemplate,
      });
      toast.success("デザインテンプレートを保存しました");
      // Reload page to apply new template
      window.location.reload();
    } catch (error) {
      toast.error("保存に失敗しました");
    }
  };

  return (
    <DashboardLayout>
      <div className="container py-8 max-w-4xl">
        <AdminHeader title="デザイン設定" />

        {isLoading ? (
          <div>読み込み中...</div>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>デザインテンプレート</CardTitle>
              <CardDescription>
                サイト全体のデザインテンプレートを選択してください
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RadioGroup value={selectedTemplate} onValueChange={setSelectedTemplate}>
                <div className="grid gap-4">
                  {DESIGN_TEMPLATES.map((template) => (
                    <div key={template.id} className="flex items-center space-x-2 border rounded-lg p-4">
                      <RadioGroupItem value={template.id} id={template.id} />
                      <Label htmlFor={template.id} className="flex-1 cursor-pointer">
                        <div className="font-semibold">{template.name}</div>
                        <div className="text-sm text-muted-foreground">{template.description}</div>
                      </Label>
                    </div>
                  ))}
                </div>
              </RadioGroup>

              <div className="mt-6">
                <Button onClick={handleSave} disabled={setSetting.isPending}>
                  {setSetting.isPending ? "保存中..." : "保存"}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}

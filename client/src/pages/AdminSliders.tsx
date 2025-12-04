import DashboardLayout from "@/components/DashboardLayout";
import AdminHeader from "@/components/AdminHeader";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Upload } from "lucide-react";
import { useState, useRef } from "react";
import { toast } from "sonner";

export default function AdminSliders() {
  const { data: sliders, isLoading, refetch } = trpc.sliders.listAll.useQuery();
  const createSlider = trpc.sliders.create.useMutation();
  const deleteSlider = trpc.sliders.delete.useMutation();
  const uploadImage = trpc.upload.image.useMutation();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('画像ファイルを選択してください');
      return;
    }

    setUploading(true);
    try {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64 = event.target?.result as string;
        const base64Data = base64.split(',')[1];
        
        const result = await uploadImage.mutateAsync({
          fileName: file.name,
          fileData: base64Data,
          mimeType: file.type,
        });

        setImageUrl(result.url);
        toast.success('画像をアップロードしました');
      };
      reader.readAsDataURL(file);
    } catch (error) {
      toast.error('画像のアップロードに失敗しました');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!imageUrl) {
      toast.error('画像をアップロードしてください');
      return;
    }

    try {
      const maxOrder = sliders?.reduce((max, s) => Math.max(max, s.displayOrder), 0) || 0;
      await createSlider.mutateAsync({
        imageUrl,
        displayOrder: maxOrder + 1,
      });
      toast.success('スライダー画像を追加しました');
      setIsDialogOpen(false);
      setImageUrl("");
      refetch();
    } catch (error) {
      toast.error('エラーが発生しました');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('本当に削除しますか？')) return;
    
    try {
      await deleteSlider.mutateAsync({ id });
      toast.success('スライダー画像を削除しました');
      refetch();
    } catch (error) {
      toast.error('削除に失敗しました');
    }
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', index.toString());
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = async (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    const dragIndex = parseInt(e.dataTransfer.getData('text/html'));
    
    if (dragIndex === dropIndex || !sliders) return;

    // Reorder logic would go here
    toast.info('並び替え機能は今後実装予定です');
  };

  return (
    <DashboardLayout>
      <div className="container py-8">
        <AdminHeader title="スライダー画像管理" onRefresh={() => refetch()} />
        <div className="mb-8">
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                画像を追加
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>スライダー画像を追加</DialogTitle>
                <DialogDescription>
                  トップページに表示する画像をアップロードしてください
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit}>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label>画像</Label>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                      className="w-full"
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      {uploading ? 'アップロード中...' : '画像をアップロード'}
                    </Button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    {imageUrl && (
                      <img src={imageUrl} alt="Preview" className="w-full h-48 object-cover rounded mt-2" />
                    )}
                  </div>
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => {
                    setIsDialogOpen(false);
                    setImageUrl("");
                  }}>
                    キャンセル
                  </Button>
                  <Button type="submit" disabled={createSlider.isPending || !imageUrl}>
                    追加
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div>読み込み中...</div>
        ) : sliders && sliders.length > 0 ? (
          <div className="grid gap-4">
            {sliders.map((slider, index) => (
              <Card
                key={slider.id}
                draggable
                onDragStart={(e) => handleDragStart(e, index)}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, index)}
                className="cursor-move"
              >
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    <div className="text-2xl font-bold text-muted-foreground">
                      {index + 1}
                    </div>
                    <img
                      src={slider.imageUrl}
                      alt={`Slider ${index + 1}`}
                      className="w-48 h-32 object-cover rounded"
                    />
                    <div className="flex-1" />
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDelete(slider.id)}
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      削除
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="p-8 text-center text-muted-foreground">
              スライダー画像がありません。画像を追加してください。
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}

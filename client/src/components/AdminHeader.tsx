import { Button } from "@/components/ui/button";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { useLocation } from "wouter";

interface AdminHeaderProps {
  title: string;
  showBackButton?: boolean;
  onRefresh?: () => void;
}

export default function AdminHeader({
  title,
  showBackButton = true,
  onRefresh,
}: AdminHeaderProps) {
  const [, setLocation] = useLocation();

  const handleBack = () => {
    window.history.back();
  };

  const handleRefresh = () => {
    if (onRefresh) {
      onRefresh();
    } else {
      window.location.reload();
    }
  };

  return (
    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
      <h1 className="text-2xl md:text-3xl font-bold whitespace-nowrap">{title}</h1>
      <div className="flex gap-2">
        {showBackButton && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleBack}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            戻る
          </Button>
        )}
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          className="flex items-center gap-2"
        >
          <RotateCcw className="h-4 w-4" />
          更新
        </Button>
      </div>
    </div>
  );
}

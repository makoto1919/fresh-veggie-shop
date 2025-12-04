import DashboardLayout from "@/components/DashboardLayout";
import AdminHeader from "@/components/AdminHeader";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export default function AdminOrders() {
  const { data: orders, isLoading } = trpc.orders.listAll.useQuery();

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return <Badge variant="default" className="bg-green-600">完了</Badge>;
      case "pending":
        return <Badge variant="secondary">保留中</Badge>;
      case "cancelled":
        return <Badge variant="destructive">キャンセル</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  return (
    <DashboardLayout>
      <div className="container py-8">
        <AdminHeader title="注文履歴" onRefresh={() => window.location.reload()} />

        {isLoading ? (
          <div>読み込み中...</div>
        ) : orders && orders.length > 0 ? (
          <div className="space-y-4">
            {orders.map((order) => {
              const orderItems = order.orderData ? JSON.parse(order.orderData) : [];
              return (
                <Card key={order.id}>
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-semibold">注文 #{order.id}</h3>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(order.createdAt), 'yyyy年MM月dd日 HH:mm')}
                        </p>
                      </div>
                      {getStatusBadge(order.status)}
                    </div>

                    <div className="grid gap-2 mb-4">
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">顧客名:</span>
                        <span className="text-sm font-medium">{order.customerName || '不明'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">メールアドレス:</span>
                        <span className="text-sm font-medium">{order.customerEmail || '不明'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">合計金額:</span>
                        <span className="text-lg font-bold">¥{(order.totalAmount / 100).toLocaleString()}</span>
                      </div>
                    </div>

                    {orderItems.length > 0 && (
                      <div className="border-t pt-4">
                        <h4 className="text-sm font-semibold mb-2">注文内容:</h4>
                        <ul className="text-sm space-y-1">
                          {orderItems.map((item: any, idx: number) => (
                            <li key={idx} className="text-muted-foreground">
                              商品ID: {item.productId} × {item.quantity}個
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card>
            <CardContent className="p-8 text-center text-muted-foreground">
              注文履歴がありません
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}

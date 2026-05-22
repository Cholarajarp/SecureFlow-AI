import { getVaultDocuments } from "@/lib/actions/queries";
import { Icon } from "@/components/icon";
import { StatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const dynamic = "force-dynamic";

export default async function VaultPage() {
  const documents = await getVaultDocuments();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-normal">Knowledge Vault</h1>
        <p className="text-sm text-muted-foreground">Approved organizational evidence available to the RAG engine.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Icon name="Database" className="text-primary" />
            Source documents
          </CardTitle>
          <CardDescription>Parsing status, source metadata, and chunk counts.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>File</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Chunks</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {documents.map((document) => {
                const metadata = typeof document.metadata === "object" && document.metadata ? document.metadata : {};
                return (
                  <TableRow key={document.id}>
                    <TableCell className="font-medium">
                      <span className="flex items-center gap-2">
                        <Icon name="FileText" className="text-primary" />
                        {document.filename}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{document.type}</Badge>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={document.status} />
                    </TableCell>
                    <TableCell>{Number((metadata as Record<string, unknown>).chunk_count ?? 0)}</TableCell>
                    <TableCell>{new Date(document.created_at).toLocaleDateString()}</TableCell>
                  </TableRow>
                );
              })}
              {!documents.length ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground">
                    No knowledge documents ingested yet.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

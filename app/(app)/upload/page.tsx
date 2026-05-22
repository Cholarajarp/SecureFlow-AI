import { uploadKnowledgeDocumentAction, uploadQuestionnaireAction } from "@/lib/actions/upload-actions";
import { SubmitButton } from "@/components/submit-button";
import { Icon } from "@/components/icon";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

export const dynamic = "force-dynamic";

async function knowledgeUploadFormAction(formData: FormData) {
  "use server";
  await uploadKnowledgeDocumentAction(formData);
}

async function questionnaireUploadFormAction(formData: FormData) {
  "use server";
  await uploadQuestionnaireAction(formData);
}

export default function UploadPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-normal">Upload Center</h1>
        <p className="text-sm text-muted-foreground">Knowledge files and incoming questionnaires.</p>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Icon name="UploadCloud" className="text-primary" />
              Knowledge document
            </CardTitle>
            <CardDescription>PDF, DOCX, XLSX, or CSV sources are parsed, chunked, embedded, and stored in pgvector.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={knowledgeUploadFormAction} className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="doc-type">Document type</Label>
                <Select id="doc-type" name="type" defaultValue="policy">
                  <option value="policy">Policy</option>
                  <option value="evidence">Evidence</option>
                  <option value="questionnaire">Past questionnaire</option>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="knowledge-file">File</Label>
                <Input id="knowledge-file" name="file" type="file" accept=".pdf,.docx,.xlsx,.csv" required />
              </div>
              <SubmitButton pendingLabel="Ingesting...">Upload and ingest</SubmitButton>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Icon name="FileSpreadsheet" className="text-primary" />
              Security questionnaire
            </CardTitle>
            <CardDescription>Excel mapping preserves workbook sheets, styles, merged cells, validations, and answer columns.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={questionnaireUploadFormAction} className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="questionnaire-file">File</Label>
                <Input id="questionnaire-file" name="file" type="file" accept=".xlsx,.csv" required />
              </div>
              <SubmitButton pendingLabel="Mapping...">Upload and map questions</SubmitButton>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

import { useRef, useState, type ChangeEvent, type RefObject } from 'react';
import { Download, Upload } from 'lucide-react';
import { api, ApiClientError, type ImportPreviewRowData } from '../../lib/api';
import { toast } from '../../components/ToastProvider';
import { Badge, Button, Card, DataTable, Dialog, Field, Textarea } from '../../ui';
import { AdminFormError, type RefreshUsers } from './AdminUserDialogs';
import { ROLE_LABELS } from './adminUserDetails';
import styles from './AdminDialogs.module.css';

function downloadPasswords(content: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'users-temp-passwords.csv';
  link.click();
  URL.revokeObjectURL(url);
}

function CsvFileInput({
  filename,
  disabled,
  onChange,
  inputRef,
}: {
  filename: string;
  disabled: boolean;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  inputRef: RefObject<HTMLInputElement | null>;
}) {
  return (
    <label className={styles.fileInput}>
      <Upload size={16} strokeWidth={1.75} aria-hidden />
      <span className={styles.fileLabel}>Chọn tệp CSV</span>
      {filename && <span className={styles.filename}>{filename}</span>}
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv,text/plain"
        aria-label="Chọn tệp CSV"
        aria-describedby={filename ? 'csv-filename' : undefined}
        disabled={disabled}
        onChange={onChange}
      />
      {filename && (
        <span className="sr-only" id="csv-filename">
          {filename}
        </span>
      )}
    </label>
  );
}

function PreviewStatus({ error }: { error: string | null }) {
  return error ? (
    <span className={styles.previewError}>{error}</span>
  ) : (
    <Badge variant="ok">Hợp lệ</Badge>
  );
}

function CsvPreview({ rows }: { rows: ImportPreviewRowData[] }) {
  return (
    <div className={styles.preview}>
      <DataTable
        label="Xem trước danh sách tài khoản"
        mobileCards={rows.map((row) => (
          <Card
            as="article"
            padding="none"
            className={styles.previewCard}
            key={`${row.line}-${row.username}`}
          >
            <div className={styles.previewHeading}>
              <strong className="font-mono">{row.username || '—'}</strong>
              <span>
                Dòng <span className="font-mono tabular-nums">{row.line}</span>
              </span>
            </div>
            <div>
              {row.displayName || '—'} · {row.cohort || '—'} · {ROLE_LABELS[row.role]}
            </div>
            <PreviewStatus error={row.error} />
          </Card>
        ))}
      >
        <thead>
          <tr>
            <th scope="col">Dòng</th>
            <th scope="col">Tên ĐN</th>
            <th scope="col">Tên hiển thị</th>
            <th scope="col">Lớp</th>
            <th scope="col">Vai trò</th>
            <th scope="col">Kiểm tra</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={`${row.line}-${row.username}`}>
              <td className="font-mono tabular-nums">{row.line}</td>
              <td className="font-mono">{row.username || '—'}</td>
              <td>{row.displayName || '—'}</td>
              <td>{row.cohort || '—'}</td>
              <td>{ROLE_LABELS[row.role]}</td>
              <td>
                <PreviewStatus error={row.error} />
              </td>
            </tr>
          ))}
        </tbody>
      </DataTable>
    </div>
  );
}

export function CsvImportDialog({ refreshUsers }: { refreshUsers: RefreshUsers }) {
  const [open, setOpen] = useState(false);
  const [csvText, setCsvText] = useState('username,display_name,cohort,role\n');
  const [filename, setFilename] = useState('');
  const [previewRows, setPreviewRows] = useState<ImportPreviewRowData[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [committedCsv, setCommittedCsv] = useState<string | null>(null);
  const busy = reading || previewing || committing;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const updateCsv = (text: string) => {
    setCsvText(text);
    setPreviewRows(null);
    setCommittedCsv(null);
  };

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError(null);
    setReading(true);
    try {
      updateCsv(await file.text());
      setFilename(file.name);
    } catch {
      setError('Không thể đọc tệp CSV.');
    } finally {
      setReading(false);
    }
  };

  const handlePreview = async () => {
    if (busy) return;
    setError(null);
    setCommittedCsv(null);
    setPreviewing(true);
    try {
      const rows = await api.adminImportPreview(csvText);
      setPreviewRows(rows);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Không thể phân tích CSV.');
    } finally {
      setPreviewing(false);
    }
  };

  const handleCommit = async () => {
    if (busy) return;
    setError(null);
    setCommitting(true);
    try {
      const outCsv = await api.adminImportCommit(csvText);
      setCommittedCsv(outCsv);
      downloadPasswords(outCsv);
      toast({
        title: 'Đã nhập danh sách tài khoản',
        description: 'File CSV mật khẩu tạm đã được tải về.',
        variant: 'ok',
      });
      await refreshUsers();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Không thể nhập tài khoản.');
    } finally {
      setCommitting(false);
    }
  };

  const validCount = previewRows?.filter((row) => row.error === null).length ?? 0;

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setPreviewRows(null);
          setError(null);
          setCommittedCsv(null);
        }
      }}
    >
      <Dialog.Trigger asChild>
        <Button icon={<Upload size={16} strokeWidth={1.75} aria-hidden />}>Nhập CSV</Button>
      </Dialog.Trigger>
      <Dialog.Content
        size="lg"
        title="Nhập danh sách tài khoản (CSV)"
        onOpenAutoFocus={(event) => {
          const input = fileInputRef.current;
          if (!input || input.disabled) return;
          event.preventDefault();
          input.focus();
        }}
        description={
          <>
            Định dạng cột: <code>username,display_name,cohort,role</code> (role mặc định là
            student).
          </>
        }
      >
        <div className={styles.form}>
          {error && <AdminFormError>{error}</AdminFormError>}
          <CsvFileInput
            filename={filename}
            disabled={busy}
            onChange={handleFile}
            inputRef={fileInputRef}
          />
          <Field htmlFor="admin-csv" label="Nội dung CSV">
            <Textarea
              id="admin-csv"
              className="font-mono"
              surface="card"
              rows={6}
              value={csvText}
              readOnly={busy}
              onChange={(event) => {
                setFilename('');
                updateCsv(event.target.value);
              }}
            />
          </Field>

          <div className={styles.csvActions}>
            <Button
              loading={previewing}
              disabled={reading || committing}
              onClick={() => void handlePreview()}
            >
              Xem trước &amp; kiểm tra
            </Button>
            {previewRows && validCount > 0 && !committedCsv && (
              <Button
                variant="primary"
                loading={committing}
                disabled={reading || previewing}
                onClick={() => void handleCommit()}
              >
                Tạo {validCount} tài khoản hợp lệ
              </Button>
            )}
            {committedCsv && (
              <Button
                variant="primary"
                icon={<Download size={16} strokeWidth={1.75} aria-hidden />}
                onClick={() => downloadPasswords(committedCsv)}
              >
                Tải lại CSV mật khẩu tạm
              </Button>
            )}
          </div>

          {previewRows && <CsvPreview rows={previewRows} />}
          <Dialog.Footer>
            <Dialog.Close asChild>
              <Button variant="ghost">Đóng</Button>
            </Dialog.Close>
          </Dialog.Footer>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}

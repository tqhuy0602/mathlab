import { useRef } from 'react';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { PremiumGate } from '../components/PremiumGate';
import { SplitPane } from '../components/SplitPane';
import { ApiClientError } from '../lib/api';
import { ConsolePanel } from '../components/workspace/ConsolePanel';
import { EditorPane } from '../features/workspace/EditorPane';
import { ProblemPane } from '../features/workspace/ProblemPane';
import { TopBar } from '../features/workspace/TopBar';
import {
  ProblemDrawer,
  ShortcutsDialog,
  SubmissionDialog,
} from '../features/workspace/WorkspaceDialogs';
import {
  useWorkspaceSession,
  type MobileView,
  type TabletView,
} from '../features/workspace/useWorkspaceSession';
import { Button, Dialog, EmptyState, Skeleton, Tabs } from '../ui';
import styles from '../features/workspace/Workspace.module.css';

export function ProblemWorkspacePage() {
  const session = useWorkspaceSession();
  const { problem, isMobile, isTablet, focusMode, navigate } = session;
  const mobileMenuRef = useRef<HTMLButtonElement>(null);
  const dialogInvoker = useRef<HTMLElement | null>(null);

  const restoreDialogFocus = (event: Event) => {
    if (dialogInvoker.current?.isConnected) {
      event.preventDefault();
      dialogInvoker.current.focus();
    }
    dialogInvoker.current = null;
  };

  if (session.loadingProblem) {
    return (
      <div className={styles.loading} role="status" aria-busy="true">
        <span className="sr-only">Đang tải bài tập...</span>
        <Skeleton className={styles.loadingBar} />
        <div className={styles.loadingBody}>
          <Skeleton className={styles.loadingStatement} />
          <div className={styles.loadingCode}>
            <Skeleton />
            <Skeleton />
          </div>
        </div>
      </div>
    );
  }

  if (
    session.problemError &&
    session.problemErrorObj instanceof ApiClientError &&
    session.problemErrorObj.code === 'PREMIUM_REQUIRED'
  ) {
    return (
      <AppShell>
        <div style={{ marginBottom: 'var(--space-4)' }}>
          <Button
            size="sm"
            variant="ghost"
            icon={<ArrowLeft size={15} strokeWidth={1.75} aria-hidden />}
            onClick={() => navigate('/problems')}
          >
            Về ngân hàng bài
          </Button>
        </div>
        <PremiumGate
          featureName="Kho bài tập nâng cao (20 bài Khó)"
          headline="Bài tập nâng cao này dành riêng cho gói Premium"
          description="Đăng ký MATLAB Lab Premium để mở khóa toàn bộ 20 bài khó chuyên sâu (đề cuối kỳ, mặt cong 3D tham số, Symbolic Jacobi/Laplace/Taylor, giải tích số & thuật toán lặp) cùng AI Tutor, Thi thử và Phân tích học tập."
          bullets={[
            'Mở khóa toàn bộ 20 bài nâng cao (Khó) kèm bộ test & lời giải chi tiết',
            'AI Tutor phân tích thuật toán, soi lỗi & tối ưu code ngay trong Workspace',
            'Exam Simulation mô phỏng thi thực hành giới hạn thời gian & chấm tự động',
            'Advanced Learning Analytics theo dõi tiến độ 7 chương & đề xuất bài tập cá nhân hóa',
          ]}
        />
      </AppShell>
    );
  }

  if (session.problemError || !problem) {
    return (
      <div className={styles.unavailable}>
        <EmptyState
          icon={<AlertTriangle size={28} strokeWidth={1.75} className={styles.errorIcon} />}
          title="Không tìm thấy bài tập"
          description="Bài tập có thể đã bị xóa hoặc đường dẫn bị sai."
          action={
            <Button variant="primary" onClick={() => navigate('/problems')}>
              Về ngân hàng bài
            </Button>
          }
        />
      </div>
    );
  }

  const goToProblem = (slug: string) => navigate(`/problems/${slug}`);
  const nextSlug = problem.nextSlug;
  const statement = (
    <ProblemPane
      problem={problem}
      tab={session.leftTab}
      onTabChange={session.setLeftTab}
      submissions={session.submissionsList}
      onSubmission={(id) => {
        dialogInvoker.current =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
        void session.openSubmissionDetail(id);
      }}
      unlockingHint={session.unlockingHint}
      onUnlockHint={session.handleUnlockHint}
      solutionConfirm={session.unlockSolutionConfirm}
      onSolutionConfirmChange={session.setUnlockSolutionConfirm}
      unlockingSolution={session.unlockingSolution}
      onUnlockSolution={session.handleUnlockSolution}
      isPremium={Boolean(session.me?.isPremium)}
      code={session.code}
      files={session.files}
      runResult={session.runResult}
      latestSubmission={session.latestSubmission}
    />
  );
  const editor = (
    <EditorPane
      filenames={['main.m', ...problem.functionFiles]}
      file={session.activeFile}
      onFileChange={session.setActiveFile}
      value={session.currentFileValue}
      runtimeError={session.runtimeError}
      onChange={session.handleCodeChange}
      onCursorChange={session.setCursor}
      fontSize={session.fontSize}
      onFontSizeChange={session.setFontSize}
      focusMode={focusMode}
      onToggleFocusMode={session.toggleFocusMode}
      onRun={session.handleRun}
      onSubmit={session.handleSubmit}
      onFormat={session.handleFormat}
      resetConfirm={session.resetConfirmOpen}
      onResetConfirmChange={session.setResetConfirmOpen}
      onReset={session.handleResetStarter}
      onOpenShortcuts={(trigger) => {
        dialogInvoker.current = trigger;
        session.setShortcutsOpen(true);
      }}
      draft={session.draftState}
      cursor={session.cursor}
      durationMs={session.runResult?.durationMs}
    />
  );
  const consolePane = (
    <ConsolePanel
      activeTab={session.consoleTab}
      onTabChange={session.setConsoleTab}
      runResult={session.runResult}
      commandTranscript={session.commandTranscript}
      onExecuteCommand={session.handleExecuteCommand}
      running={session.running}
      submission={session.latestSubmission}
      submitting={session.submitting}
      figures={session.runResult?.figures ?? []}
      workspace={session.runResult?.workspace ?? []}
      showInputTab={session.showInputTab}
      inputs={session.inputs}
      onInputsChange={session.setInputs}
      collapsible={!isMobile}
      collapsed={session.consoleCollapsed}
      onToggleCollapsed={session.toggleConsoleCollapsed}
      nextSlug={nextSlug}
      onGoNext={nextSlug ? () => goToProblem(nextSlug) : undefined}
      onOpenSolution={session.openSolutionTab}
    />
  );
  const code = (
    <div className={styles.codeSplit} data-console-collapsed={session.consoleCollapsed}>
      <SplitPane
        direction="vertical"
        storageKey="mlab_split_v"
        defaultRatio={0.62}
        minRatio={0.25}
        maxRatio={0.85}
        first={editor}
        second={consolePane}
      />
    </div>
  );

  const compactDesktop = session.viewportWidth < 1280;
  const goToView = (value: string) => {
    if (isMobile) session.changeMobileView(value as MobileView);
    else if (isTablet) session.setTabletView(value as TabletView);
  };

  return (
    <Tabs.Root
      className={styles.root}
      data-workspace="true"
      value={
        isMobile
          ? session.mobileView
          : isTablet
            ? focusMode
              ? 'code'
              : session.tabletView
            : 'desktop'
      }
      onValueChange={goToView}
    >
      <Dialog.Root open={session.drawerOpen} onOpenChange={session.setDrawerOpen}>
        <TopBar
          hidden={focusMode}
          mobile={isMobile}
          tabletSwitch={
            isTablet ? (
              <Tabs.List variant="segmented" aria-label="Chuyển vùng làm việc">
                <Tabs.Trigger value="statement">Đề bài</Tabs.Trigger>
                <Tabs.Trigger value="code">Code</Tabs.Trigger>
              </Tabs.List>
            ) : undefined
          }
          xp={isTablet ? undefined : session.me?.xp}
          isPremium={Boolean(session.me?.isPremium)}
          aiActive={session.leftTab === 'ai'}
          prevSlug={problem.prevSlug}
          nextSlug={problem.nextSlug}
          running={session.running}
          submitting={session.submitting}
          submitDisabled={!session.isHydrated}
          onOpenDrawer={() => session.setDrawerOpen(true)}
          onNavigate={goToProblem}
          onRandom={session.handleRandomNav}
          onRun={session.handleRun}
          onStop={session.handleStop}
          onSubmit={session.handleSubmit}
          onToggleAi={() => {
            session.setLeftTab(session.leftTab === 'ai' ? 'statement' : 'ai');
            if (isMobile) session.changeMobileView('statement');
            else if (isTablet) session.setTabletView('statement');
          }}
          mobileMenuRef={mobileMenuRef}
        />
        <ProblemDrawer
          items={session.problemList?.items}
          currentSlug={problem.slug}
          onNavigate={() => session.setDrawerOpen(false)}
          onCloseAutoFocus={
            isMobile
              ? (event) => {
                  event.preventDefault();
                  mobileMenuRef.current?.focus();
                }
              : undefined
          }
        />
      </Dialog.Root>

      {isMobile && (
        <Tabs.List className={styles.mobileTabs} aria-label="Chuyển vùng làm việc">
          <Tabs.Trigger value="statement">Đề</Tabs.Trigger>
          <Tabs.Trigger value="editor">Code</Tabs.Trigger>
          <Tabs.Trigger value="console" onClick={() => session.changeMobileView('console')}>
            Kết quả
          </Tabs.Trigger>
        </Tabs.List>
      )}

      <main className={styles.body} data-focus-mode={focusMode} aria-label="Không gian làm bài">
        {isMobile ? (
          <>
            <Tabs.Content
              value="statement"
              className={styles.view}
              tabIndex={-1}
              forceMount
              hidden={session.mobileView !== 'statement'}
            >
              {statement}
            </Tabs.Content>
            <Tabs.Content value="editor" className={styles.view} tabIndex={-1}>
              {editor}
            </Tabs.Content>
            <Tabs.Content value="console" className={styles.view} tabIndex={-1}>
              {consolePane}
            </Tabs.Content>
          </>
        ) : isTablet ? (
          <>
            <Tabs.Content
              value="statement"
              className={styles.view}
              tabIndex={-1}
              forceMount
              hidden={focusMode || session.tabletView !== 'statement'}
            >
              {statement}
            </Tabs.Content>
            <Tabs.Content value="code" className={styles.view} tabIndex={-1}>
              {code}
            </Tabs.Content>
          </>
        ) : (
          <SplitPane
            key={compactDesktop ? 'compact' : 'wide'}
            direction="horizontal"
            storageKey="mlab_split_h"
            defaultRatio={compactDesktop ? 0.43 : 0.46}
            minRatio={0.25}
            maxRatio={0.65}
            first={statement}
            second={code}
          />
        )}
      </main>

      <ShortcutsDialog
        open={session.shortcutsOpen}
        onOpenChange={session.setShortcutsOpen}
        onCloseAutoFocus={restoreDialogFocus}
      />
      <SubmissionDialog
        open={session.subDetailOpen}
        submission={session.selectedSubmission}
        loading={session.loadingSubDetail}
        onClose={session.closeSubmissionDetail}
        onLoad={session.loadSubmission}
        onCloseAutoFocus={restoreDialogFocus}
      />
    </Tabs.Root>
  );
}

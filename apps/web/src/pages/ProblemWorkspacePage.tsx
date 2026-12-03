import { useRef } from 'react';
import { AlertTriangle } from 'lucide-react';
import { SplitPane } from '../components/SplitPane';
import { ConsolePanel } from '../components/workspace/ConsolePanel';
import { EditorPane } from '../features/workspace/EditorPane';
import { ProblemPane } from '../features/workspace/ProblemPane';
import { StatusBar } from '../features/workspace/StatusBar';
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
        <Skeleton className={styles.loadingStatus} />
      </div>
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
          prevSlug={problem.prevSlug}
          nextSlug={problem.nextSlug}
          running={session.running}
          submitting={session.submitting}
          onOpenDrawer={() => session.setDrawerOpen(true)}
          onNavigate={goToProblem}
          onRandom={session.handleRandomNav}
          onRun={session.handleRun}
          onStop={session.handleStop}
          onSubmit={session.handleSubmit}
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
            <Tabs.Content value="statement" className={styles.view} tabIndex={-1}>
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
            <Tabs.Content value="statement" className={styles.view} tabIndex={-1}>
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
            defaultRatio={compactDesktop ? 0.4 : 0.42}
            minRatio={0.25}
            maxRatio={0.65}
            first={statement}
            second={code}
          />
        )}
      </main>

      <StatusBar
        draft={session.draftState}
        cursor={session.cursor}
        durationMs={session.runResult?.durationMs}
      />
      <ShortcutsDialog
        open={session.shortcutsOpen}
        onOpenChange={session.setShortcutsOpen}
        onCloseAutoFocus={restoreDialogFocus}
      />
      <SubmissionDialog
        submission={session.selectedSubmission}
        loading={session.loadingSubDetail}
        onClose={() => session.setSelectedSubmission(null)}
        onLoad={session.loadSubmission}
        onCloseAutoFocus={restoreDialogFocus}
      />
    </Tabs.Root>
  );
}

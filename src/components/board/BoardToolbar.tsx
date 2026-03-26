import React from 'react';
import {
  PlusIcon,
  ZoomInIcon,
  ZoomOutIcon,
  Trash2Icon,
  SquareIcon,
  BrainIcon,
  BoxIcon,
  SearchIcon,
  FileTextIcon } from
'lucide-react';
import { BoardTheme } from '../../hooks/useBoardTheme';
import { AdvisorDropdown } from './AdvisorDropdown';
import { UsageCounter } from './UsageCounter';
import { Advisor } from '../../types/advisor';

interface BoardToolbarProps {
  onAddNode: () => void;
  onAddGroup: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  onClearAll: () => void;
  zoom: number;
  theme: BoardTheme;
  onToggleTheme: () => void;
  advisors: Advisor[];
  selectedAdvisor: Advisor | null;
  placementMode: boolean;
  onAdvisorSelect: (advisor: Advisor) => void;
  onAdvisorCancel: () => void;
  onScan: () => void;
  isScanning: boolean;
  onTextToGraph: () => void;
  isGeneratingGraph: boolean;
  usage: { used: number; limit: number; tier: string } | null;
  onUpgradeClick: () => void;
}
export function BoardToolbar({
  onAddNode,
  onAddGroup,
  onZoomIn,
  onZoomOut,
  onZoomReset,
  onClearAll,
  zoom,
  theme,
  onToggleTheme,
  advisors,
  selectedAdvisor,
  placementMode,
  onAdvisorSelect,
  onAdvisorCancel,
  onScan,
  isScanning,
  onTextToGraph,
  isGeneratingGraph,
  usage,
  onUpgradeClick,
}: BoardToolbarProps) {
  const handleClear = () => {
    if (
    window.confirm(
      'Are you sure you want to clear the entire board? This cannot be undone.'
    ))
    {
      onClearAll();
    }
  };
  const ToolButton = ({
    onClick,
    icon: Icon,
    title




  }: {onClick: () => void;icon: React.ElementType;title: string;}) =>
  <button
    onClick={onClick}
    title={title}
    className="w-9 h-9 rounded-lg flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground">

      <Icon className="w-4 h-4" />
    </button>;

  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1 p-1.5 bg-card/90 backdrop-blur-sm border border-border rounded-xl shadow-lg">
      <ToolButton
        onClick={onAddNode}
        icon={PlusIcon}
        title="Add Thought (double-click canvas)" />

      <ToolButton onClick={onAddGroup} icon={SquareIcon} title="Add Group" />

      <div className="w-px h-6 bg-border mx-1" />

      <ToolButton onClick={onZoomOut} icon={ZoomOutIcon} title="Zoom Out" />
      <button
        onClick={onZoomReset}
        title="Reset View"
        className="px-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors min-w-[3rem]">

        {Math.round(zoom * 100)}%
      </button>
      <ToolButton onClick={onZoomIn} icon={ZoomInIcon} title="Zoom In" />

      <div className="w-px h-6 bg-border mx-1" />

      <button
        onClick={onToggleTheme}
        title={
        theme === 'neuron' ? 'Switch to Clean theme' : 'Switch to Brain theme'
        }
        className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${theme === 'neuron' ? 'bg-purple-100 text-purple-700 hover:bg-purple-200' : 'bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground'}`}>

        {theme === 'neuron' ?
        <BrainIcon className="w-4 h-4" /> :

        <BoxIcon className="w-4 h-4" />
        }
      </button>

      <div className="w-px h-6 bg-border mx-1" />

      <AdvisorDropdown
        advisors={advisors}
        selectedAdvisor={selectedAdvisor}
        placementMode={placementMode}
        onSelect={onAdvisorSelect}
        onCancel={onAdvisorCancel}
      />

      <button
        onClick={onScan}
        disabled={isScanning}
        title="Discover hidden connections"
        className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${isScanning ? 'opacity-50 pointer-events-none' : ''} bg-teal-50 text-teal-500 hover:bg-teal-100 hover:text-teal-600 dark:bg-teal-950/30 dark:text-teal-400 dark:hover:bg-teal-950/50`}>
        <SearchIcon className={`w-4 h-4 ${isScanning ? 'animate-pulse' : ''}`} />
      </button>

      <button
        onClick={onTextToGraph}
        disabled={isGeneratingGraph}
        title="Text to Graph — paste text and extract a thought graph"
        className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${isGeneratingGraph ? 'opacity-50 pointer-events-none' : ''} bg-indigo-50 text-indigo-500 hover:bg-indigo-100 hover:text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400 dark:hover:bg-indigo-950/50`}>
        <FileTextIcon className={`w-4 h-4 ${isGeneratingGraph ? 'animate-pulse' : ''}`} />
      </button>

      {usage && (
        <>
          <div className="w-px h-6 bg-border mx-1" />
          <UsageCounter
            used={usage.used}
            limit={usage.limit}
            tier={usage.tier}
            onUpgradeClick={onUpgradeClick}
          />
        </>
      )}

      <div className="w-px h-6 bg-border mx-1" />

      <button
        onClick={handleClear}
        title="Clear Board"
        className="w-9 h-9 rounded-lg flex items-center justify-center transition-colors text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive">

        <Trash2Icon className="w-4 h-4" />
      </button>
    </div>);

}
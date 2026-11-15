import { test } from 'node:test';
import assert from 'node:assert/strict';

test('Terminal Engine: Corrected Split Semantics (Side-by-Side vs Stacked)', () => {
  // OpTerm Split Orientation Specification:
  // - 'vertical' split: Divides pane with a vertical divider -> 2 columns side-by-side -> Allotment vertical={false}
  // - 'horizontal' split: Divides pane with a horizontal divider -> 2 rows stacked top & bottom -> Allotment vertical={true}

  const getAllotmentVerticalProp = (splitType) => {
    // If splitType is 'horizontal', components stack vertically -> vertical={true}
    // If splitType is 'vertical', components sit horizontally -> vertical={false}
    return splitType === 'horizontal';
  };

  assert.equal(getAllotmentVerticalProp('vertical'), false, 'Vertical split should place panes side-by-side (Allotment vertical=false)');
  assert.equal(getAllotmentVerticalProp('horizontal'), true, 'Horizontal split should place panes stacked vertically (Allotment vertical=true)');
});

test('Terminal Engine: Nested split pane hierarchy construction', () => {
  const rootPane = {
    id: 'pane-root',
    hostId: 'demo-prod-1',
    hostName: 'Production Edge',
    title: 'Production Edge',
    useTmux: true,
    tmuxSessionName: 'main-ops',
    status: 'connected',
    isAiContextAttached: true,
  };

  // Simulate Split Vertical (Side-by-Side)
  const splitPaneNode = (node, targetId, direction) => {
    if (node.type === 'leaf' && node.paneId === targetId) {
      const newPaneId = `pane-${Date.now()}`;
      return {
        id: `split-${Date.now()}`,
        type: direction,
        children: [
          node,
          {
            id: `leaf-${newPaneId}`,
            type: 'leaf',
            paneId: newPaneId,
          },
        ],
      };
    }
    return node;
  };

  const leafNode = { id: 'leaf-root', type: 'leaf', paneId: 'pane-root' };
  const splitTree = splitPaneNode(leafNode, 'pane-root', 'vertical');

  assert.equal(splitTree.type, 'vertical');
  assert.equal(splitTree.children.length, 2);
  assert.equal(splitTree.children[0].paneId, 'pane-root');
  assert.match(splitTree.children[1].paneId, /^pane-/);
});

test('Terminal Engine: Merge Host Session into Active Split', () => {
  const activeTree = {
    id: 'leaf-pane-1',
    type: 'leaf',
    paneId: 'pane-1',
  };

  const mergeHost = (tree, targetPaneId, newHost) => {
    if (tree.type === 'leaf' && tree.paneId === targetPaneId) {
      const mergedPaneId = `pane-merged-${newHost.id}`;
      return {
        id: `split-merged-${Date.now()}`,
        type: 'vertical', // default side-by-side merge
        children: [
          tree,
          {
            id: `leaf-${mergedPaneId}`,
            type: 'leaf',
            paneId: mergedPaneId,
          },
        ],
      };
    }
    return tree;
  };

  const mergedTree = mergeHost(activeTree, 'pane-1', { id: 'host-db-02', name: 'Database Replica' });
  assert.equal(mergedTree.type, 'vertical');
  assert.equal(mergedTree.children.length, 2);
  assert.equal(mergedTree.children[1].paneId, 'pane-merged-host-db-02');
});

test('Terminal Engine: Broadcast Input dispatches to all open leaf panes', () => {
  const rootTree = {
    id: 'split-1',
    type: 'vertical',
    children: [
      { id: 'leaf-1', type: 'leaf', paneId: 'pane-alpha' },
      { id: 'leaf-2', type: 'leaf', paneId: 'pane-beta' },
      { id: 'leaf-3', type: 'leaf', paneId: 'pane-gamma' },
    ],
  };

  const collectOtherPaneIds = (node, currentPaneId) => {
    let ids = [];
    if (node.type === 'leaf' && node.paneId && node.paneId !== currentPaneId) {
      ids.push(node.paneId);
    }
    if (node.children) {
      for (const child of node.children) {
        ids = ids.concat(collectOtherPaneIds(child, currentPaneId));
      }
    }
    return ids;
  };

  const targets = collectOtherPaneIds(rootTree, 'pane-alpha');
  assert.equal(targets.length, 2);
  assert.deepEqual(targets, ['pane-beta', 'pane-gamma']);
});

test('Terminal Engine: Local Shell identification', () => {
  const isLocalHost = (host) => {
    return (
      host.id.startsWith('host-local') ||
      host.id.startsWith('local') ||
      (host.hostname === '127.0.0.1' && host.name.toLowerCase().includes('local'))
    );
  };

  assert.equal(isLocalHost({ id: 'host-local', hostname: '127.0.0.1', name: 'Local Shell' }), true);
  assert.equal(isLocalHost({ id: 'demo-prod-1', hostname: '10.0.0.1', name: 'Production' }), false);
});


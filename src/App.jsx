
import React, { useState, useCallback, useMemo } from 'react';
import ReactFlow, {
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  Position,
  MarkerType,
} from 'reactflow';
import 'reactflow/dist/style.css';

const sampleJSON = `{
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "address": {
      "street": "123 Main St",
      "city": "New York",
      "zipCode": "10001"
    },
    "hobbies": ["reading", "coding", "traveling"],
    "isActive": true,
    "balance": null
  },
  "items": [
    {
      "id": 101,
      "title": "Laptop",
      "price": 1299.99
    },
    {
      "id": 102,
      "title": "Mouse",
      "price": 29.99
    }
  ]
}`;

const getNodeStyle = (type, isHighlighted = false) => {
  const baseStyle = {
    padding: '10px',
    borderRadius: '8px',
    border: '2px solid',
    fontSize: '12px',
    fontWeight: '500',
    minWidth: '120px',
    textAlign: 'center',
  };

  if (isHighlighted) {
    return {
      ...baseStyle,
      backgroundColor: '#fef08a',
      borderColor: '#eab308',
      color: '#713f12',
      boxShadow: '0 0 10px rgba(234, 179, 8, 0.5)',
    };
  }

  switch (type) {
    case 'object':
      return {
        ...baseStyle,
        backgroundColor: '#ddd6fe',
        borderColor: '#8b5cf6',
        color: '#5b21b6',
      };
    case 'array':
      return {
        ...baseStyle,
        backgroundColor: '#dcfce7',
        borderColor: '#22c55e',
        color: '#15803d',
      };
    case 'primitive':
      return {
        ...baseStyle,
        backgroundColor: '#fed7aa',
        borderColor: '#f97316',
        color: '#c2410c',
      };
    default:
      return baseStyle;
  }
};

const createTreeFromJSON = (obj, path = '$', parentId = null) => {
  const nodes = [];
  const edges = [];
  let nodeId = 0;

  const traverse = (current, currentPath, parentNodeId, x = 0, y = 0, level = 0) => {
    const currentNodeId = `node-${nodeId++}`;
    
    if (Array.isArray(current)) {
      // Array node
      nodes.push({
        id: currentNodeId,
        type: 'default',
        position: { x, y },
        data: { 
          label: `Array[${current.length}]`,
          path: currentPath,
          type: 'array',
          value: current
        },
        style: getNodeStyle('array'),
      });

      if (parentNodeId) {
        edges.push({
          id: `edge-${parentNodeId}-${currentNodeId}`,
          source: parentNodeId,
          target: currentNodeId,
          type: 'smoothstep',
          markerEnd: { type: MarkerType.ArrowClosed },
        });
      }

      current.forEach((item, index) => {
        const childPath = `${currentPath}[${index}]`;
        const childX = x + (index - (current.length - 1) / 2) * 200;
        const childY = y + 150;
        traverse(item, childPath, currentNodeId, childX, childY, level + 1);
      });

    } else if (typeof current === 'object' && current !== null) {
      // Object node
      const keys = Object.keys(current);
      nodes.push({
        id: currentNodeId,
        type: 'default',
        position: { x, y },
        data: { 
          label: `Object{${keys.length}}`,
          path: currentPath,
          type: 'object',
          value: current
        },
        style: getNodeStyle('object'),
      });

      if (parentNodeId) {
        edges.push({
          id: `edge-${parentNodeId}-${currentNodeId}`,
          source: parentNodeId,
          target: currentNodeId,
          type: 'smoothstep',
          markerEnd: { type: MarkerType.ArrowClosed },
        });
      }

      keys.forEach((key, index) => {
        const childPath = `${currentPath}.${key}`;
        const childX = x + (index - (keys.length - 1) / 2) * 200;
        const childY = y + 150;
        traverse(current[key], childPath, currentNodeId, childX, childY, level + 1);
      });

    } else {
      // Primitive node
      const displayValue = current === null ? 'null' : String(current);
      const label = currentPath.includes('[') 
        ? displayValue 
        : `${currentPath.split('.').pop()}: ${displayValue}`;
      
      nodes.push({
        id: currentNodeId,
        type: 'default',
        position: { x, y },
        data: { 
          label,
          path: currentPath,
          type: 'primitive',
          value: current
        },
        style: getNodeStyle('primitive'),
      });

      if (parentNodeId) {
        edges.push({
          id: `edge-${parentNodeId}-${currentNodeId}`,
          source: parentNodeId,
          target: currentNodeId,
          type: 'smoothstep',
          markerEnd: { type: MarkerType.ArrowClosed },
        });
      }
    }

    return currentNodeId;
  };

  traverse(obj, path, null, 0, 0);
  return { nodes, edges };
};

const App = () => {
  const [jsonInput, setJsonInput] = useState(sampleJSON);
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [searchPath, setSearchPath] = useState('');
  const [searchMessage, setSearchMessage] = useState('');
  const [jsonError, setJsonError] = useState('');

  const generateTree = useCallback(() => {
    try {
      const parsedJSON = JSON.parse(jsonInput);
      setJsonError('');
      const { nodes: newNodes, edges: newEdges } = createTreeFromJSON(parsedJSON);
      setNodes(newNodes);
      setEdges(newEdges);
      setSearchMessage('');
    } catch (error) {
      setJsonError('Invalid JSON: ' + error.message);
      setNodes([]);
      setEdges([]);
    }
  }, [jsonInput, setNodes, setEdges]);

  const handleSearch = useCallback(() => {
    if (!searchPath.trim()) {
      setSearchMessage('');
      // Reset highlighting
      setNodes((nds) =>
        nds.map((node) => ({
          ...node,
          style: getNodeStyle(node.data.type, false),
        }))
      );
      return;
    }

    const matchingNode = nodes.find((node) => 
      node.data.path.toLowerCase().includes(searchPath.toLowerCase()) ||
      node.data.path === searchPath
    );

    if (matchingNode) {
      setSearchMessage('Match found');
      // Highlight matching node
      setNodes((nds) =>
        nds.map((node) => ({
          ...node,
          style: getNodeStyle(node.data.type, node.id === matchingNode.id),
        }))
      );
    } else {
      setSearchMessage('No match found');
      // Reset highlighting
      setNodes((nds) =>
        nds.map((node) => ({
          ...node,
          style: getNodeStyle(node.data.type, false),
        }))
      );
    }
  }, [searchPath, nodes, setNodes]);

  const clearAll = useCallback(() => {
    setJsonInput('');
    setNodes([]);
    setEdges([]);
    setSearchPath('');
    setSearchMessage('');
    setJsonError('');
  }, [setNodes, setEdges]);

  return (
    <div className="h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <div className="bg-white shadow-sm border-b p-4">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">JSON Tree Visualizer</h1>
        
        {/* Controls */}
        <div className="flex flex-wrap gap-4 items-start">
          {/* JSON Input */}
          <div className="flex-1 min-w-96">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              JSON Input
            </label>
            <textarea
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              placeholder="Paste your JSON here..."
              className="w-full h-32 p-3 border border-gray-300 rounded-lg resize-none font-mono text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            {jsonError && (
              <p className="mt-1 text-sm text-red-600">{jsonError}</p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-2">
            <button
              onClick={generateTree}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              Generate Tree
            </button>
            <button
              onClick={clearAll}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium"
            >
              Clear All
            </button>
          </div>

          {/* Search */}
          <div className="flex-1 min-w-64">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Search Path
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={searchPath}
                onChange={(e) => setSearchPath(e.target.value)}
                placeholder="e.g., $.user.name, items[0]"
                className="flex-1 p-2 border border-gray-300 rounded-lg font-mono text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              />
              <button
                onClick={handleSearch}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
              >
                Search
              </button>
            </div>
            {searchMessage && (
              <p className={`mt-1 text-sm ${searchMessage.includes('found') ? 'text-green-600' : 'text-red-600'}`}>
                {searchMessage}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Tree Visualization */}
      <div className="flex-1 relative">
        {nodes.length > 0 ? (
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            nodesDraggable={true}
            nodesConnectable={false}
            elementsSelectable={true}
          >
            <Controls />
            <MiniMap />
            <Background variant="dots" gap={12} size={1} />
          </ReactFlow>
        ) : (
          <div className="flex items-center justify-center h-full">
            <div className="text-center text-gray-500">
              <p className="text-lg mb-2">No tree to display</p>
              <p className="text-sm">Enter valid JSON and click "Generate Tree" to visualize</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;


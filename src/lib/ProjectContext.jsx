import React, { createContext, useState, useContext, useEffect, useRef } from 'react';

const ProjectContext = createContext();

const STORAGE_KEY = 'containerPlan_activeProject';

/**
 * Global ProjectState — single source of truth shared across all pages.
 *
 * Shape:
 *   {
 *     id,          // DB id (null for unsaved)
 *     name,
 *     modules,     // array of {id, type, gx, gy, level}
 *     elements,    // array of floorplan openings (doors, windows)
 *     walls,       // array of interior walls
 *     config,      // container config snapshot
 *     costs,       // cost snapshot
 *   }
 */
export const ProjectProvider = ({ children }) => {
  const [activeProject, setActiveProject] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const initialLoad = useRef(true);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setActiveProject(parsed);
      }
    } catch (error) {
      console.error('Failed to load active project from localStorage:', error);
    } finally {
      setIsLoading(false);
      initialLoad.current = false;
    }
  }, []);

  // Persist to localStorage whenever project changes (skip initial load)
  useEffect(() => {
    if (isLoading) return;
    if (activeProject) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(activeProject));
      } catch (error) {
        console.error('Failed to save active project to localStorage:', error);
      }
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [activeProject, isLoading]);

  /**
   * setProject — merge-updates the active project.
   * Pass a full project object (id, name, modules, elements, walls, config, costs, …).
   * Existing fields are preserved unless overridden.
   */
  const setProject = (project) => {
    if (!project) {
      setActiveProject(null);
      return;
    }
    setActiveProject((prev) => {
      const next = { ...(prev || {}), ...project };
      // Debug log as requested
      console.log('[ProjectState]', next);
      return next;
    });
  };

  /**
   * loadCombination — replace the entire project with data from a module combination.
   * This is the primary entry point from ModulCombinations → Configurator.
   */
  const loadCombination = (projectData) => {
    const next = {
      id: projectData.id || null,
      name: projectData.name || '',
      combinationName: projectData.combinationName || '',
      modules: Array.isArray(projectData.modules) ? projectData.modules : [],
      elements: Array.isArray(projectData.elements) ? projectData.elements : [],
      walls: Array.isArray(projectData.walls) ? projectData.walls : [],
      config: projectData.config || {},
      costs: projectData.costs || {},
      // raw serialized fields for loadProject() compatibility
      modules_json: JSON.stringify(Array.isArray(projectData.modules) ? projectData.modules : []),
      elements_json: JSON.stringify(Array.isArray(projectData.elements) ? projectData.elements : []),
      container_size: projectData.container_size || '20ft',
      doors_count: projectData.doors_count || 1,
      windows_count: projectData.windows_count || 2,
      wall_material: projectData.wall_material || 'standard_stahl',
      insulation: projectData.insulation || 'keine',
      floor_material: projectData.floor_material || 'standard_sperrholz',
      roof_type: projectData.roof_type || 'standard_flachdach',
      exterior_color: projectData.exterior_color || 'RAL 7001',
      usage_type: projectData.usage_type || 'buero',
      status: projectData.status || 'entwurf',
    };
    console.log('[ProjectState] loadCombination →', next);
    setActiveProject(next);
  };

  const clearProject = () => {
    setActiveProject(null);
  };

  return (
    <ProjectContext.Provider value={{ activeProject, setProject, loadCombination, clearProject, isLoading }}>
      {children}
    </ProjectContext.Provider>
  );
};

export const useActiveProject = () => {
  const context = useContext(ProjectContext);
  if (!context) {
    throw new Error('useActiveProject must be used within a ProjectProvider');
  }
  return context;
};
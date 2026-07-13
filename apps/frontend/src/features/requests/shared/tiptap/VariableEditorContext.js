import { createContext } from 'react';

/**
 * Lets a Variable node's React NodeView (deep inside the ProseMirror tree)
 * reach back up to TemplateEditor's "open the config modal" handler without
 * prop-drilling through TipTap internals.
 */
export const VariableNodeViewContext = createContext(null);

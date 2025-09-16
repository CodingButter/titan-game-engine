import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { GameListPage } from './pages/GameListPage';
import { GameEditorPage } from './pages/GameEditorPage';
import { CommunityAssetsPage } from './pages/CommunityAssetsPage';

function App(): React.JSX.Element {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/games" element={<GameListPage />} />
        <Route path="/games/:id/edit" element={<GameEditorPage />} />
        <Route path="/assets" element={<CommunityAssetsPage />} />
      </Routes>
    </Layout>
  );
}

export default App;
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import { useRetrieveStatements } from '@/hooks/useRetrieveStatements';
import CTASection from './CTASection';
import StatementModal from './StatementModal';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Link from 'next/link';

const roleLabels = {
  politician: "Politician",
  organization: "Organization",
  dev: "Developer",
  citizen: "Citizen",
  activist: "Activist"
};

const roleColors = {
  politician: "purple",
  organization: "teal",
  dev: "green",
  citizen: "yellow",
  activist: "gray"
};

const DirectoryComponent: React.FC = () => {
  const [selectedStatement, setSelectedStatement] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'expiry-asc' | 'expiry-desc'>('newest');
  const [roleFilter, setRoleFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  
  const { statements, loading, error, retrieveStatements } = useRetrieveStatements();

  // Function to refresh data
  const refreshData = useCallback(async () => {
    try {
      await retrieveStatements();
      setLastRefresh(new Date());
      console.log('Directory data refreshed');
    } catch (err) {
      console.error('Failed to refresh directory data:', err);
    }
  }, [retrieveStatements]);

  // Set up auto-refresh every 30 seconds
  useEffect(() => {
    const refreshInterval = setInterval(() => {
      if (!loading) {
        refreshData();
      }
    }, 30000); // 30 seconds

    // Clean up interval on component unmount
    return () => clearInterval(refreshInterval);
  }, [loading, refreshData]);

  const openModal = (statement: any) => {
    setSelectedStatement(statement);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedStatement(null);
  };

  const handleSortChange = (order: 'newest' | 'oldest' | 'expiry-asc' | 'expiry-desc') => {
    setSortOrder(order);
  };

  const handleRoleFilterChange = (role: string) => {
    setRoleFilter(role);
    setCurrentPage(1);
  };

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  const handleItemsPerPageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setItemsPerPage(Number(e.target.value));
    setCurrentPage(1);
  };

  // Manual refresh function
  const handleManualRefresh = () => {
    refreshData();
  };

  // Toggling sort order
  const toggleSortOrder = () => {
    setSortOrder(prev => prev === 'newest' ? 'oldest' : 'newest');
  };

  // Filter and sort statements
  const filteredStatements = statements
    .filter(statement => {
      const matchesSearch = 
        statement.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        statement.metadata.stringAnnotations.submitter_addr?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        statement.entityKey.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesRole = roleFilter === 'all' || 
        statement.metadata.stringAnnotations.role === roleFilter;
      
      return matchesSearch && matchesRole;
    })
    .sort((a, b) => {
      switch (sortOrder) {
        case 'newest':
          return (b.metadata.numericAnnotations.timestamp || 0) - (a.metadata.numericAnnotations.timestamp || 0);
        case 'oldest':
          return (a.metadata.numericAnnotations.timestamp || 0) - (b.metadata.numericAnnotations.timestamp || 0);
        case 'expiry-asc':
          return (a.metadata.numericAnnotations.expiry || 0) - (b.metadata.numericAnnotations.expiry || 0);
        case 'expiry-desc':
          return (b.metadata.numericAnnotations.expiry || 0) - (a.metadata.numericAnnotations.expiry || 0);
        default:
          return 0;
      }
    });

  // Pagination
  const totalPages = Math.ceil(filteredStatements.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedStatements = filteredStatements.slice(startIndex, startIndex + itemsPerPage);

  useEffect(() => {
    refreshData();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#F6F6F6] to-white">
      <Navigation />
      
      <main className="flex-1 relative overflow-hidden py-12">
        {/* Background Animation */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full bg-red-100 opacity-20 animate-pulse-soft"></div>
          <div className="absolute bottom-1/3 right-1/3 w-48 h-48 rounded-full bg-red-200 opacity-15 animate-pulse-soft" style={{ animationDelay: "1s" }}></div>
          <div className="absolute top-1/3 right-1/4 w-32 h-32 rounded-full bg-red-300 opacity-10 animate-pulse-soft" style={{ animationDelay: "2s" }}></div>
          
          <div className="absolute inset-0 opacity-[0.2]" style={{
            backgroundImage: `linear-gradient(to right, gray 1px, transparent 1px),
                              linear-gradient(to bottom, gray 1px, transparent 1px)`,
            backgroundSize: '50px 50px'
          }} />
          
          {[...Array(15)].map((_, i) => (
            <div key={i} className="absolute w-2 h-2 bg-red-400 rounded-full opacity-30"
              style={{
                top: `${Math.random() * 100}%`,
                left: `${Math.random() * 100}%`,
                animation: `float 20s infinite ease-in-out`,
                animationDelay: `${Math.random() * 5}s`,
              }} />
          ))}
        </div>

        <div className="container mx-auto px-4 relative z-10">
          {/* Refresh indicator and button */}
          <div className="flex justify-between items-center mb-6">
            <div className="text-center flex-1">
              <h1 className="text-4xl md:text-5xl font-bold text-black mb-2">Public Directory</h1>
              <p className="text-lg text-gray-600 max-w-3xl mx-auto">
                Browse all public commitments and statements submitted to the decentralized registry for political transparency.
              </p>
            </div>
            <div className="text-black/70 flex flex-col items-end">
              <Button
                size="sm"
                variant="outline"
                onClick={handleManualRefresh}
                disabled={loading}
                className="flex items-center gap-2"
              >
                <svg 
                  className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} 
                  fill="none" 
                  viewBox="0 0 24 24" 
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Refresh
              </Button>
              <p className="py-2 text-xs text-gray-500">
                Last updated: {lastRefresh.toLocaleTimeString()}
                <br />
                {/*<span className="text-green-600">Auto-refresh every 30s</span>*/}
              </p>
            </div>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-8 shadow-elegant border-glow mb-8 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
              <p className="text-lg text-gray-600">Loading statements from blockchain...</p>
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-6 mb-8">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-lg font-medium text-red-800">Error loading statements</h3>
                  <p className="text-gray-700 mt-2">{error}</p>
                  <button
                    onClick={refreshData}
                    className="mt-3 bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors duration-200"
                  >
                    Try Again
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Filters and Search */}
          {!loading && !error && (
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-elegant border-glow-2 mb-8 slide-up">
              <div className="text-black/70 flex flex-col md:flex-row gap-4 items-center justify-between">
                <label className="text-black/90 px-2 py-3 font-semibold">
                    Search:
                </label>
                <div className="text-black w-full md:w-2/5">
                  <input
                    type="text"
                    placeholder="Search statements, addresses, or entity keys..."
                    className="text-black w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                    value={searchQuery}
                    onChange={handleSearch}
                  />
                </div>
              
                <div className="flex flex-wrap gap-3">
                  <label className="text-black/90 px-4 py-3 font-semibold">
                    Sort and Filter:
                  </label>
                  <select
                    className="text-black/70 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200 bg-white"
                    value={roleFilter}
                    onChange={(e) => handleRoleFilterChange(e.target.value)}
                  >
                    <option value="all">All Roles</option>
                    <option value="politician">Politician</option>
                    <option value="organization">Organization</option>
                    <option value="dev">Developer</option>
                    <option value="citizen">Citizen</option>
                    <option value="activist">Activist</option>
                  </select>
                  <select
                    className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200 bg-white"
                    value={sortOrder}
                    onChange={(e) => handleSortChange(e.target.value as any)}
                  >
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                    <option value="expiry-asc">Expiry: Soonest</option>
                    <option value="expiry-desc">Expiry: Latest</option>
                  </select>
                </div>

                <div>
                  <Link href="/submit">
                    <Button size="md" variant="primary" className="shadow-button-1">
                      Submit Yourself!
                    </Button>
                  </Link>
                </div>

              </div>
            </div>
          )}

          {/* Directory Table */}
          {!loading && !error && (
            <>
              <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-elegant border-glow-2 overflow-hidden slide-up">
                <div className="overflow-x-auto">
                  <table className="min-w-full border-black">
                    <thead className="bg-[#CECECE] border-b border-black">
                      <tr>
                        <th scope="col" className="px-6 py-4 text-left text-s font-medium text-black/80 uppercase tracking-wider">
                          Serial No.
                        </th>
                        <th scope="col" className="px-6 py-4 text-left text-s font-meduim text-black/80 uppercase tracking-wider">
                          Statement
                          <button 
                            className="hover:bg-[#BA0C0C] rounded ml-2 transition-colors items-center max-w-3" onClick={toggleSortOrder}>
                            <img src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTN_4UBLdr2DLApx9jKRHCp2m16xFzeN1R2gw&s" />
                          </button>
                        </th>
                        <th scope="col" className="px-6 py-4 text-left text-m font-medium text-black/80 uppercase tracking-wider">
                          Role
                        </th>
                        <th scope="col" className="px-6 py-4 text-left text-l font-medium text-black/80 uppercase tracking-wider">
                          Expiry
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedStatements.map((statement, index) => (
                        <tr 
                          key={statement.entityKey} 
                          className={`cursor-pointer transition-all duration-150 group ${
                            index % 2 === 0 ? 'bg-white' : 'bg-[#EEEEEE]'
                          } hover:bg-[#BA0C0C]/100 border-b border-black/50`}
                          onClick={() => openModal(statement)}
                        >
                          <td className="px-14 py-8 whitespace-nowrap text-m font-medium text-gray-900 group-hover:text-white">
                            {startIndex + index + 1}
                          </td>
                          <td className="px-6 py-4 text-l text-black/80 max-w-md">
                            <p className="line-clamp-2 group-hover:text-white transition-colors duration-300">
                              {statement.content}          -- said by {statement.metadata.stringAnnotations.author || 'N/A'}
                            </p>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <Badge 
                              color={roleColors[statement.metadata.stringAnnotations.role as keyof typeof roleColors] as any || 'gray'}
                              className="transition-all duration-300 group-hover:scale-105"
                            >
                              {roleLabels[statement.metadata.stringAnnotations.role as keyof typeof roleLabels] || statement.metadata.stringAnnotations.role}
                            </Badge>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-m text-black/60 group-hover:text-white">
                            {statement.metadata.numericAnnotations.expiry 
                              ? new Date(statement.metadata.numericAnnotations.expiry).toLocaleDateString()
                              : 'N/A'
                            }
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Pagination */}
              {totalPages > 0 && (
                <div className="mt-6 flex flex-col sm:flex-row justify-between items-center bg-white/80 backdrop-blur-sm rounded-2xl p-4 shadow-elegant border-glow-2 gap-4">
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-gray-700">Show</span>
                    <select
                      className="text-black/70 px-3 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                      value={itemsPerPage}
                      onChange={handleItemsPerPageChange}
                    >
                      <option value={2}>2</option>
                      <option value={5}>5</option>
                      <option value={10}>10</option>
                      <option value={15}>15</option>
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                    </select>
                    <span className="text-sm text-gray-700">entries per page</span>
                  </div>
                  
                  <div className="text-sm text-gray-700">
                    Showing <span className="font-medium">{startIndex + 1}</span> to{' '}
                    <span className="font-medium">{Math.min(startIndex + itemsPerPage, filteredStatements.length)}</span> of{' '}
                    <span className="font-medium">{filteredStatements.length}</span> results
                  </div>
                  
                  <div className="flex space-x-2">
                    <Button 
                      size="sm"
                      variant="outline"
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      className="min-w-[80px]"
                    >
                      Previous
                    </Button>
                    
                    <Button 
                      size="sm"
                      variant="outline"
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                      disabled={currentPage === totalPages}
                      className="min-w-[80px]"
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}

              {/* Empty State */}
              {filteredStatements.length === 0 && !loading && (
                <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-8 shadow-elegant border-glow text-center">
                  <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <h3 className="mt-2 text-lg font-medium text-gray-900">No statements found</h3>
                  <p className="mt-1 text-gray-500">
                    {searchQuery || roleFilter !== 'all' 
                      ? 'Try adjusting your search or filter criteria.' 
                      : 'No statements have been submitted yet.'}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      
      {/* Statement Modal */}
      <StatementModal 
        statement={selectedStatement} 
        isOpen={isModalOpen} 
        onClose={closeModal} 
      />

      <style jsx global>{`
        @keyframes float {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          50% { transform: translateY(-10px) rotate(5deg); }
        }
        @keyframes pulse-soft {
          0%, 100% { opacity: 0.2; }
          50% { opacity: 0.3; }
        }
        .animate-pulse-soft {
          animation: pulse-soft 4s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
        .slide-up {
          animation: slideUp 0.5s ease-out;
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .shadow-elegant {
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05), 0 0 0 1px rgba(0, 0, 0, 0.03);
        }
        .border-glow {
          position: relative;
        }
        .border-glow::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          border-radius: inherit;
          padding: 1px;
          background: linear-gradient(45deg, #f3f4f6, #e5e7eb, #f3f4f6);
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
        }
        .line-clamp-2 {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
      `}</style>
    </div>
  );
};

export default DirectoryComponent;
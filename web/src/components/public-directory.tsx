'use client';

import React, { useState, useEffect } from 'react';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import { useRetrieveStatements } from '@/hooks/useRetrieveStatements';
import CTASection from './CTASection';

const roleLabels = {
  politician: "Politician",
  organization: "Organization",
  dev: "Developer",
  citizen: "Citizen",
  activist: "Activist"
};

const roleColors = {
  politician: "bg-purple-100 text-purple-800",
  organization: "bg-blue-100 text-blue-800",
  dev: "bg-green-100 text-green-800",
  citizen: "bg-yellow-100 text-yellow-800",
  activist: "bg-red-100 text-red-800"
};

// Modal component for statement details
const StatementModal: React.FC<{
  statement: any;
  isOpen: boolean;
  onClose: () => void;
}> = ({ statement, isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 backdrop-blur-3xl flex items-center justify-center z-50 p-4">
      <div className="modal-container modal-pop max-w-2xl w-full max-h-[120vh]">
        <div className="modal-content overflow-y-auto">
          <div className="p-6">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-2xl font-bold text-gray-800">Statement Details</h2>
              <button
                onClick={onClose}
                className="text-gray-500 hover:text-gray-700 text-2xl"
              >
                &times;
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-medium text-gray-500">Statement</h3>
                <p className="text-gray-800 mt-1">{statement.content}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Role</h3>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium mt-1 ${roleColors[statement.metadata.stringAnnotations.role as keyof typeof roleColors] || 'bg-gray-100 text-gray-800'}`}>
                    {roleLabels[statement.metadata.stringAnnotations.role as keyof typeof roleLabels] || statement.metadata.stringAnnotations.role}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-500">Expiry Date</h3>
                  <p className="text-gray-800 mt-1">
                    {statement.metadata.numericAnnotations.expiry 
                      ? new Date(statement.metadata.numericAnnotations.expiry).toLocaleDateString()
                      : 'N/A'
                    }
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-500">Submitted On</h3>
                  <p className="text-gray-800 mt-1">
                    {statement.metadata.numericAnnotations.timestamp 
                      ? new Date(statement.metadata.numericAnnotations.timestamp).toLocaleDateString()
                      : 'N/A'
                    }
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-500">Status</h3>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium mt-1 ${'bg-green-100 text-green-800'}`}>
                    Verified
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-500">Author Address</h3>
                <p className="text-gray-800 font-mono text-sm mt-1 break-all">
                  {statement.metadata.stringAnnotations.submitter_addr || statement.metadata.owner || 'N/A'}
                </p>
              </div>

              {statement.metadata.stringAnnotations.ipfs_hash && (
                <div>
                  <h3 className="text-sm font-medium text-gray-500">IPFS Hash</h3>
                  <p className="text-gray-800 font-mono text-sm mt-1 break-all">
                    {statement.metadata.stringAnnotations.ipfs_hash}
                  </p>
                </div>
              )}

              <div>
                <h3 className="text-sm font-medium text-gray-500">Entity Key</h3>
                <p className="text-gray-800 font-mono text-sm mt-1 break-all">
                  {statement.entityKey}
                </p>
              </div>

              <div className="pt-4 border-t border-gray-200">
                <button
                  onClick={onClose}
                  className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-6 rounded-lg transition-colors duration-200"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const DirectoryComponent: React.FC = () => {
  const [selectedStatement, setSelectedStatement] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'expiry-asc' | 'expiry-desc'>('newest');
  const [roleFilter, setRoleFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(15);
  
  const { statements, loading, error, retrieveStatements } = useRetrieveStatements();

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
    retrieveStatements();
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
          <div className="text-center mb-8 slide-up">
            <h1 className="text-4xl md:text-5xl font-bold text-black mb-4">Public Directory</h1>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">
              Browse all public commitments and statements submitted to the decentralized registry for political transparency.
            </p>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-8 shadow-elegant border-glow mb-8 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading statements from blockchain...</p>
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
                  <h3 className="text-sm font-medium text-red-800">Error loading statements</h3>
                  <p className="text-sm text-red-700 mt-2">{error}</p>
                  <button
                    onClick={() => retrieveStatements()}
                    className="mt-3 bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded-lg text-sm"
                  >
                    Try Again
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Filters and Search */}
          {!loading && !error && (
            <div className="text-black/70 bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-elegant border-glow mb-8 slide-up">
              <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                <div className="w-full md:w-1/2">
                  <input
                    type="text"
                    placeholder="Search statements, addresses, or entity keys..."
                    className="text-black/70 w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                    value={searchQuery}
                    onChange={handleSearch}
                  />
                </div>
                <div className="flex flex-wrap gap-3">
                  <select
                    className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200 bg-white"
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
              </div>
            </div>
          )}

          {/* Directory Table */}
          {!loading && !error && (
            <>
              <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-elegant border-glow overflow-hidden slide-up">
                <div className="overflow-x-auto">
                  <table className="min-w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Serial No.
                        </th>
                        <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Statement
                        </th>
                        <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Role
                        </th>
                        <th scope="col" className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Expiry
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedStatements.map((statement, index) => (
                        <tr 
                          key={statement.entityKey} 
                          className={`cursor-pointer transition-all duration-150 shadow-hover group ${
                            index % 2 === 0 ? 'bg-[#FEFEFE]' : 'bg-[#EEEEEE]'
                          } hover:bg-red-50 border-b border-gray-100`}
                          onClick={() => openModal(statement)}
                        >
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {startIndex + index + 1}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-800 max-w-md">
                            <p className="line-clamp-2 group-hover:text-red-700 transition-colors duration-300">
                              {statement.content}
                            </p>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${roleColors[statement.metadata.stringAnnotations.role as keyof typeof roleColors] || 'bg-gray-100 text-gray-800'}`}>
                              {roleLabels[statement.metadata.stringAnnotations.role as keyof typeof roleLabels] || statement.metadata.stringAnnotations.role}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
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
                <div className="mt-6 flex flex-col sm:flex-row justify-between items-center bg-white/80 backdrop-blur-sm rounded-2xl p-4 shadow-elegant border-glow gap-4">
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-gray-700">Show</span>
                    <select
                      className="text-black/70 px-3 py-1.5 border border-gray-300 rounded-md text-sm"
                      value={itemsPerPage}
                      onChange={handleItemsPerPageChange}
                    >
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
                    <button 
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      className="px-3 py-1.5 rounded-md bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium transition-colors"
                    >
                      Previous
                    </button>
                    <button 
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                      disabled={currentPage === totalPages}
                      className="px-3 py-1.5 rounded-md bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium transition-colors"
                    >
                      Next
                    </button>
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

      <CTASection />

      <Footer />
      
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
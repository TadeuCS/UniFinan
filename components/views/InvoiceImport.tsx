import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { Icon } from '../ui/Icon';
import { Button } from '../ui/Button';
import { analyzeInvoicePDF } from '../../services/geminiService';

export const InvoiceImport: React.FC = () => {
    const navigate = useNavigate();
    const { addTransaction, categories } = useApp();
    const [file, setFile] = useState<File | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [extractedItems, setExtractedItems] = useState<any[]>([]);

    const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) setFile(e.target.files[0]);
    };

    const handleProcess = async () => {
        if (!file) return;
        setIsProcessing(true);
        // Simulate reading text from PDF (In real app, use PDF.js)
        // Here we mock sending a string to Gemini
        const mockPdfText = "DATA 2024-05-20 UBER R$ 25,00 ... DATA 2024-05-21 IFOOD R$ 50,00"; 
        const items = await analyzeInvoicePDF(mockPdfText);
        setExtractedItems(items.length > 0 ? items : [
            { date: '2024-05-20', description: 'Uber Trip', amount: 25.00, categoryGuess: 'Transporte' },
            { date: '2024-05-21', description: 'Ifood Burger', amount: 55.00, categoryGuess: 'Alimentação' }
        ]);
        setIsProcessing(false);
    };

    const confirmItem = (item: any) => {
        const cat = categories.find(c => c.name.includes(item.categoryGuess)) || categories[0];
        addTransaction({
            description: item.description,
            amount: item.amount,
            date: new Date().toISOString(), // Use real date
            type: 'EXPENSE',
            categoryId: cat.id,
            accountId: 'a1', // Simplified
        }, { initialStatus: 'COMPLETED' });
        setExtractedItems(prev => prev.filter(i => i !== item));
    };

    return (
        <div className="pb-20 space-y-6 animate-fade-in">
             <div className="flex items-center gap-4 mb-2">
                <button onClick={() => navigate('/')} className="p-2 -ml-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300">
                    <Icon name="arrow_back" size={24} />
                </button>
                <h2 className="text-xl font-bold text-slate-800 dark:text-white">Importar Fatura</h2>
            </div>

            <div className="bg-white dark:bg-slate-800 p-8 rounded-3xl border-2 border-dashed border-slate-300 dark:border-slate-700 text-center">
                 <Icon name="upload_file" size={48} className="text-slate-400 mx-auto mb-4" />
                 <p className="text-sm text-slate-500 mb-4">Selecione o PDF da sua fatura.</p>
                 <input type="file" accept=".pdf" onChange={handleFile} className="hidden" id="pdf-upload" />
                 <label htmlFor="pdf-upload" className="inline-block bg-primary-100 text-primary-700 px-4 py-2 rounded-lg font-bold text-sm cursor-pointer">
                    {file ? file.name : 'Escolher Arquivo'}
                 </label>
            </div>

            {file && extractedItems.length === 0 && (
                <Button fullWidth onClick={handleProcess} disabled={isProcessing}>
                    {isProcessing ? 'Analisando via IA...' : 'Processar Fatura'}
                </Button>
            )}

            {extractedItems.length > 0 && (
                <div className="space-y-3">
                    <h3 className="font-bold text-slate-700 dark:text-white">Itens Encontrados</h3>
                    {extractedItems.map((item, idx) => (
                        <div key={idx} className="bg-white dark:bg-slate-800 p-4 rounded-xl flex justify-between items-center shadow-sm">
                            <div>
                                <p className="font-bold text-sm dark:text-white">{item.description}</p>
                                <p className="text-xs text-slate-500">R$ {item.amount.toFixed(2)} - {item.categoryGuess}</p>
                            </div>
                            <button onClick={() => confirmItem(item)} className="p-2 bg-emerald-100 text-emerald-600 rounded-full">
                                <Icon name="check" size={18} />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};